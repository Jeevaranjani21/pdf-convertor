import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Get the section from around the CSS to the end
start_line = 1340  # Around where the CSS starts
end_line = len(lines)
section = ''.join(lines[start_line:end_line])
print("Section from line 1340 to end:")
print(repr(section))