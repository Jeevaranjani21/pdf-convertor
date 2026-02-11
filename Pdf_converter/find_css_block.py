import sys

# Set the encoding to utf-8 for stdout
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Look for the beginning of the CSS block that should be part of a template literal
# Search backwards from line 1357
for i in range(1356, -1, -1):  # 1356 is index for line 1357
    if '<style' in lines[i] or 'css`' in lines[i] or 'style`' in lines[i]:
        print(f"Found start near line {i+1}: {repr(lines[i])}")
        # Print from that line to line 1357
        print("\nBlock from start to line 1357:")
        for j in range(i, min(len(lines), 1360)):
            print(f"{j+1:4d}: {repr(lines[j])}")
        break
else:
    # If we didn't find a clear start, let's look for a pattern of CSS code
    css_pattern_found = False
    for i in range(min(len(lines)-1, 1356), -1, -1):
        line = lines[i].strip()
        if line.endswith('{') and ('.' in line or '#' in line or line.startswith('.')):
            # Potential CSS selector
            print(f"Potential CSS block starts around line {i+1}: {repr(lines[i])}")
            # Print the CSS block
            print("\nPotential CSS block:")
            for j in range(i, min(len(lines), i+20)):  # Print up to 20 lines
                print(f"{j+1:4d}: {repr(lines[j])}")
                if '}</style>' in lines[j]:
                    print("Found end of style block!")
                    break
            break