import sys
sys.stdout.reconfigure(encoding='utf-8')
with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find the return statement and see the full structure
for i in range(len(lines)):
    if 'return (' in lines[i]:
        print(f'Start of return statement at line {i+1}: {repr(lines[i])}')
        # Print until we find the corresponding closing parenthesis
        paren_count = 0
        for j in range(i, len(lines)):
            line = lines[j]
            paren_count += line.count('(') - line.count(')')
            print(f'{j+1:4d}: {repr(line)}')
            if j > i and paren_count == 0 and ');' in line:
                print(f'End of return statement found at line {j+1}')
                break
        break