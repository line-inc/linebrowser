#!/usr/bin/env python3
# Replace the version details (Properties > Details in Windows) inside a prebuilt
# Windows .exe/.sfx, in place. Used for the 7-Zip installer stub
# (other-licenses/7zstub/firefox/7zSD.*.sfx), which Mozilla ships prebuilt as
# "Firefox, Mozilla, 18.05": it is the outside of LineBrowser-*-Setup.exe.
# The new version block must fit in the space of the old one.
# Usage: python3 -I replace-pe-version.py FILE.sfx VERSION (e.g. 1.0.4)
import struct
import sys

path, version = sys.argv[1], sys.argv[2]
pe = bytearray(open(path, "rb").read())
STRINGS = [
    ("CompanyName", "Line Inc."),
    ("FileDescription", "Line Browser Setup"),
    ("FileVersion", version),
    ("LegalCopyright", "Line Inc."),
    ("ProductName", "Line Browser"),
    ("ProductVersion", version),
]

# --- PE headers and the resource section
lfanew = struct.unpack_from("<I", pe, 0x3C)[0]
assert pe[lfanew:lfanew + 4] == b"PE\0\0", "not a PE file"
coff = lfanew + 4
nsec, = struct.unpack_from("<H", pe, coff + 2)
optsize, = struct.unpack_from("<H", pe, coff + 16)
opt = coff + 20
magic, = struct.unpack_from("<H", pe, opt)
ddir = opt + (96 if magic == 0x10B else 112)
rsrc_rva, _ = struct.unpack_from("<II", pe, ddir + 2 * 8)
sections = []
for s in range(nsec):
    o = opt + optsize + 40 * s
    vsize, va, rawsize, rawptr = struct.unpack_from("<IIII", pe, o + 8)
    sections.append((va, max(vsize, rawsize), rawptr))


def off(rva):
    for va, size, raw in sections:
        if va <= rva < va + size:
            return raw + rva - va
    raise ValueError(hex(rva))


base = off(rsrc_rva)


def entries(dir_off):
    named, ids = struct.unpack_from("<HH", pe, dir_off + 12)
    for i in range(named + ids):
        name, target = struct.unpack_from("<II", pe, dir_off + 16 + 8 * i)
        yield name, target


# RT_VERSION (16) -> first name -> first language -> data entry
data_entry = None
for name, t in entries(base):
    if name == 16:
        _, t2 = next(entries(base + (t & 0x7FFFFFFF)))
        _, t3 = next(entries(base + (t2 & 0x7FFFFFFF)))
        data_entry = base + t3
assert data_entry is not None, "no version resource"
data_rva, old_size = struct.unpack_from("<II", pe, data_entry)
start = off(data_rva)
old = bytes(pe[start:start + old_size])
assert old[6:6 + 30] == "VS_VERSION_INFO".encode("utf-16-le"), "unexpected version block"


# --- a new VS_VERSIONINFO block
def pad(b):
    return b + b"\0" * (-len(b) % 4)


def node(key, value=b"", text=False, children=b""):
    """wLength, wValueLength, wType, key, padding, value, padding, children"""
    k = (key + "\0").encode("utf-16-le")
    head_len = 6 + len(k)
    body = pad(b"\0" * 6 + k)[head_len:]  # padding after the key
    vlen = len(value) // 2 if text else len(value)
    blob = pad(k and (b"\0" * 6 + k + body + value)) + children
    blob = struct.pack("<HHH", len(blob), vlen, 1 if text else 0) + blob[6:]
    return blob


def string(key, val):
    return pad(node(key, (val + "\0").encode("utf-16-le"), text=True))


nums = [int(x) for x in (version.split(".") + ["0"] * 4)[:4]]
ms, ls = (nums[0] << 16) | nums[1], (nums[2] << 16) | nums[3]
fixed_off = 6 + 32
fixed_off += -fixed_off % 4
fixed = bytearray(old[fixed_off:fixed_off + 52])
assert struct.unpack_from("<I", fixed, 0)[0] == 0xFEEF04BD, "no VS_FIXEDFILEINFO"
struct.pack_into("<IIII", fixed, 8, ms, ls, ms, ls)  # file and product version

table = node("040904B0", children=b"".join(string(k, v) for k, v in STRINGS))
sfi = node("StringFileInfo", children=pad(table))
var = node("VarFileInfo", children=pad(node("Translation", struct.pack("<HH", 0x0409, 0x04B0))))
new = node("VS_VERSION_INFO", bytes(fixed), children=pad(sfi) + var)

if len(new) > old_size:
    sys.exit(f"replace-pe-version: new block {len(new)} bytes > old {old_size} bytes in {path}")
pe[start:start + old_size] = new + b"\0" * (old_size - len(new))
struct.pack_into("<I", pe, data_entry + 4, len(new))
open(path, "wb").write(pe)
print(f"replace-pe-version: {path}: Line Browser {version} ({len(new)}/{old_size} bytes)")
