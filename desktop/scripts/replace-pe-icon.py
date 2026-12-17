#!/usr/bin/env python3
# Replace the icon inside a prebuilt Windows .exe/.sfx, in place.
# Used for the 7-Zip installer stub (other-licenses/7zstub/firefox/7zSD.*.sfx),
# which Mozilla ships prebuilt with the Firefox logo; it becomes the icon of
# LineBrowser-*-Setup.exe. Each new image must fit in the old image's space.
# Usage: python3 -I replace-pe-icon.py FILE.exe NEW.ico
import struct
import sys

exe_path, ico_path = sys.argv[1], sys.argv[2]
pe = bytearray(open(exe_path, "rb").read())
ico = open(ico_path, "rb").read()

# --- new icon images, keyed by (width, height)
new = {}
for i in range(struct.unpack_from("<H", ico, 4)[0]):
    w, h, _, _, _, bpp, size, off = struct.unpack_from("<BBBBHHII", ico, 6 + 16 * i)
    key = (w or 256, h or 256)
    if key not in new or bpp > new[key][0]:
        new[key] = (bpp, ico[off:off + size])

# --- PE headers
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
    raise ValueError(f"RVA {rva:#x} not in a section")


rsrc = off(rsrc_rva)


def entries(dir_off):
    named, ids = struct.unpack_from("<HH", pe, dir_off + 12)
    for e in range(named + ids):
        name, data = struct.unpack_from("<II", pe, dir_off + 16 + 8 * e)
        yield name, data


def leaves(type_id):
    """{resource id: file offset of its IMAGE_RESOURCE_DATA_ENTRY}"""
    out = {}
    for t, tdata in entries(rsrc):
        if t != type_id:
            continue
        for rid, rdata in entries(rsrc + (tdata & 0x7FFFFFFF)):
            for _, ldata in entries(rsrc + (rdata & 0x7FFFFFFF)):
                out[rid] = rsrc + ldata
    return out


icons = leaves(3)      # RT_ICON
groups = leaves(14)    # RT_GROUP_ICON
assert icons and groups, "no icon resources found"

replaced = 0
for gentry in groups.values():
    grva, gsize = struct.unpack_from("<II", pe, gentry)
    g = off(grva)
    count, = struct.unpack_from("<H", pe, g + 4)
    for i in range(count):
        e = g + 6 + 14 * i
        w, h, _, _, _, bpp, _, icon_id = struct.unpack_from("<BBBBHHIH", pe, e)
        key = (w or 256, h or 256)
        if key not in new:
            sys.exit(f"new icon has no {key[0]}x{key[1]} image")
        nbpp, data = new[key]
        dentry = icons[icon_id]
        drva, dsize = struct.unpack_from("<II", pe, dentry)
        if len(data) > dsize:
            sys.exit(f"{key[0]}x{key[1]}: new image {len(data)} bytes > old {dsize}")
        d = off(drva)
        pe[d:d + dsize] = data + b"\0" * (dsize - len(data))
        struct.pack_into("<I", pe, dentry + 4, len(data))          # data entry size
        struct.pack_into("<HI", pe, e + 6, nbpp, len(data))         # group: bpp, bytes
        replaced += 1

open(exe_path, "wb").write(pe)
print(f"replace-pe-icon: {replaced} icon images replaced in {exe_path}")
