import sys
sys.stdout.reconfigure(encoding='utf-8')
with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Look for the JSX structure around the style tag
for i in range(len(lines)):
    if 'style>{`' in lines[i]:
        print(f'Line {i+1}: {repr(lines[i])}')
        # Print surrounding lines to see the JSX structure
        for j in range(max(0, i-5), min(len(lines), i+15)):
            marker = '>>> ' if j == i else '    '
            print(f'{marker}{j+1:4d}: {repr(lines[j])}')
        break