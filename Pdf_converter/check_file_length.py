import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Check the end of the file
print(f"Total lines in file: {len(lines)}")
print("End of file:")
for i in range(max(0, len(lines)-10), len(lines)):
    print(f'{i+1:4d}: {repr(lines[i])}')

# Check around line 1357 specifically if it still exists
if len(lines) >= 1357:
    print(f"\nLine 1357:")
    print(f'1357: {repr(lines[1356])}')  # 0-indexed
else:
    print(f"\nLine 1357 does not exist. File only has {len(lines)} lines.")