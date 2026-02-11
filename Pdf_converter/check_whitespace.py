import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Check the exact content around line 1356-1357
print("Line 1356:", repr(lines[1355]))  # 0-indexed so 1355 for line 1356
print("Line 1357:", repr(lines[1356]))  # 0-indexed so 1356 for line 1357