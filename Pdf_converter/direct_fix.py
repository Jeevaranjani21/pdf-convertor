import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# Find where the actual component ends (before export default)
export_line_idx = -1
for i, line in enumerate(lines):
    if 'export default App' in line:
        export_line_idx = i
        break

if export_line_idx != -1:
    # Find the actual end of the App component function before the export
    # Look backwards from the export line for the closing brace
    component_end_idx = -1
    for i in range(export_line_idx - 1, max(-1, export_line_idx - 20), -1):  # Look back up to 20 lines
        if lines[i].strip() == '}' and not lines[i].startswith('  }') and not lines[i].startswith('    }'):
            # This might be the end of the component function
            # Check if it's after a return statement
            # Look for the most recent function definition or return before this brace
            component_end_idx = i
            break
    
    if component_end_idx != -1:
        # Keep everything from the beginning up to and including the component end
        # Then add the export statement
        corrected_lines = lines[:component_end_idx + 1] + ['\n'] + [lines[export_line_idx]]
        
        # Write the corrected content back
        with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'w', encoding='utf-8') as f:
            f.writelines(corrected_lines)
        
        print(f"Fixed the file by keeping content up to line {component_end_idx + 1} and the export statement.")
        print(f"New file has {len(corrected_lines)} lines.")
    else:
        print("Could not find the end of the component function")
else:
    print("Could not find the export default statement")