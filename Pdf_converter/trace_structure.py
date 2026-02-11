import sys
sys.stdout.reconfigure(encoding='utf-8')
with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Look at the structure from the second return statement (line 439) to the style tag (line 668) and the problematic area (around 1357)
print("Structure from return statement at line 439 to style tag at line 668:")
for i in range(438, 675):  # From line 439 to a bit after 668
    marker = '>>> ' if i+1 == 668 else '    '
    print(f'{marker}{i+1:4d}: {repr(lines[i])}')

print("\n\nStructure from style tag to the problematic area:")
for i in range(665, 675):  # Around the style tag
    marker = '>>> ' if i+1 == 668 else '    '
    print(f'{marker}{i+1:4d}: {repr(lines[i])}')

print("\n\nStructure around the problematic area (line 1357):")
for i in range(1352, 1365):  # Around line 1357
    marker = '>>> ' if i+1 == 1357 else '    '
    print(f'{marker}{i+1:4d}: {repr(lines[i])}')