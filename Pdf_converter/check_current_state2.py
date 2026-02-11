import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print(f'Total lines in file: {len(lines)}')
print('Around line 1357:')
start = max(0, 1352)
end = min(len(lines), 1362)
for i in range(start, end):
    marker = '>>> ' if i+1 == 1357 else '    '
    print(f'{marker}{i+1:4d}: {repr(lines[i])}')

print('\nLast 10 lines:')
for i in range(max(0, len(lines)-10), len(lines)):
    print(f'{i+1:4d}: {repr(lines[i])}')