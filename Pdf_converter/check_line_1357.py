import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Check the end of the file
print("End of file:")
for i in range(max(0, len(lines)-15), len(lines)):
    print(f'{i+1:4d}: {repr(lines[i])}')

# Also check around line 1357 specifically
print(f"\nAround line 1357:")
start_check = max(0, 1357-5)
end_check = min(len(lines), 1357+5)
for i in range(start_check, end_check):
    marker = '>>> ' if i+1 == 1357 else '    '
    print(f'{marker}{i+1:4d}: {repr(lines[i])}')