#!/usr/bin/env python3
"""Line Browser: fails when a Windows package needs a DLL that a clean Windows lacks.
Usage: python3 -I check-windows-dlls.py win64|legacy-win32|legacy-win64 PACKAGE.zip"""
import struct
import sys
import zipfile


def imports(b):
    """DLL names of the normal (not delay-loaded) import table."""
    pe = struct.unpack_from("<I", b, 0x3C)[0]
    count, opt = struct.unpack_from("<H", b, pe + 6)[0], struct.unpack_from("<H", b, pe + 20)[0]
    o = pe + 24
    secs = [struct.unpack_from("<IIII", b, o + opt + 40 * i + 8) for i in range(count)]

    def at(rva):
        return next(rva - v + p for vs, v, rs, p in secs if v <= rva < v + max(vs, rs))

    table = struct.unpack_from("<I", b, o + (112 if struct.unpack_from("<H", b, o)[0] == 0x20B else 96) + 8)[0]
    if not table:
        return
    x = at(table)
    while name := struct.unpack_from("<I", b, x + 12)[0]:
        start = at(name)
        yield b[start:b.index(b"\0", start)].decode("ascii").lower()
        x += 20


edition, package = sys.argv[1:3]
z = zipfile.ZipFile(package)
names = {n.rsplit("/", 1)[-1].lower() for n in z.namelist()}
# Windows 10 and 11 have the Universal CRT; 7 and 8 do not
own = ("msvcp", "vcruntime", "concrt", "vccorlib") + (
    ("api-ms-win-c", "ucrtbase") if edition.startswith("legacy") else ())


def in_windows7(d):
    """Windows 7 has the first version (l1-1-0) of the api-ms-win-core files."""
    return d.startswith("api-ms-win-core-") and d.endswith("-l1-1-0.dll") and "timezone" not in d


missing = {}
for n in z.namelist():
    if n.lower().endswith((".dll", ".exe")):
        for d in imports(z.read(n)):
            if d.startswith(own) and d not in names and not in_windows7(d):
                missing.setdefault(d, n)
for d, n in sorted(missing.items()):
    print(f"MISSING in the Windows package: {d} (needed by {n})", file=sys.stderr)
if missing:
    sys.exit(1)
print("Windows package: all Microsoft runtime files are inside")
