import sys
sys.stdout.reconfigure(encoding='utf-8')
with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Count how many return statements there are
returns = []
lines = content.split('\n')
for i, line in enumerate(lines):
    if 'return (' in line:
        returns.append(i+1)

print(f"Found {len(returns)} return statements at lines: {returns}")

# Since the error is at line 1357, let's look for the return statement that contains the style tag
for i in range(len(lines)):
    if i + 1 >= 600 and i + 1 <= 700:  # Look around where the style tag starts
        if 'return (' in lines[i]:
            print(f"Return statement around line {i+1}: {repr(lines[i])}")
            # Print the structure around the style tag
            for j in range(max(0, i), min(len(lines), i+600)):  # Look ahead about 600 lines
                if j == 667:  # The line before style tag
                    print(f'>>> {j+1:4d}: {repr(lines[j])}')
                elif j == 668:  # The line with style tag
                    print(f'>>> {j+1:4d}: {repr(lines[j])}')
                elif j+1 == 1357:  # The problematic line
                    print(f'>>> {j+1:4d}: {repr(lines[j])}')
                elif j+1 == 1358:  # The line after
                    print(f'>>> {j+1:4d}: {repr(lines[j])}')
                else:
                    print(f'    {j+1:4d}: {repr(lines[j])}')
                
                # Stop after showing the area around the issue
                if j+1 >= 1360:
                    break
            break