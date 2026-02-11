import sys
import os

# Set the encoding to utf-8 for stdout
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Print lines around the problematic area
start = max(0, 1350)  # Line numbers are 1-indexed, so subtract 1
end = min(len(lines), 1365)

print(f"Lines {start+1} to {end}:")
for i in range(start, end):
    print(f"{i+1:4d}: {repr(lines[i])}")

# Look for the return statement that contains the template literal
for i, line in enumerate(lines):
    if 'return (' in line:
        print(f"\nReturn statement found at line {i+1}")
        # Print the next 50 lines after the return statement
        for j in range(i, min(len(lines), i+50)):
            print(f"{j+1:4d}: {repr(lines[j])}")
        break