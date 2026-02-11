import sys
sys.stdout.reconfigure(encoding='utf-8')
with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Look at the second return statement around line 439
start_line = 438  # 0-indexed for line 439
for i in range(max(0, start_line-5), min(len(lines), start_line+15)):
    marker = '>>> ' if i == start_line else '    '
    print(f'{marker}{i+1:4d}: {repr(lines[i])}')