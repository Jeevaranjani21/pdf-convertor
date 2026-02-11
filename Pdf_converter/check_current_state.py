import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print("Current structure around the problematic area:")
for i in range(max(0, len(lines)-15), len(lines)):
    print(f'{i+1:4d}: {repr(lines[i])}')