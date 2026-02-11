import sys
import os

# Set the encoding to utf-8 for stdout
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find the template literal with CSS
for i in range(len(lines)-1, -1, -1):
    if '`}</style>' in lines[i]:
        print(f"Template literal ends at line {i+1}: {repr(lines[i])}")
        # Search backwards for the beginning of the template literal
        for j in range(i, -1, -1):
            if 'css`' in lines[j] or 'style`' in lines[j] or lines[j].strip().startswith('`'):
                print(f"Template literal starts at line {j+1}: {repr(lines[j])}")
                # Print the whole template literal
                print("\nFull template literal:")
                for k in range(j, i+1):
                    print(f"{k+1:4d}: {lines[k].rstrip()}")
                break
        break