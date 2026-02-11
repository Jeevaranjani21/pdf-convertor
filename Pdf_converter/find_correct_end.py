import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the correct end of the component and the export statement
export_pos = content.find('export default App;')
if export_pos != -1:
    # Find the actual end of the App component function before the export
    # Look for the last proper closing before the export
    before_export = content[:export_pos]
    
    # Find the last occurrence of a proper function closing brace
    # Look backwards to find the actual end of the App function
    lines_before_export = before_export.split('\n')
    
    # Find the last proper closing of the return statement
    # Look for the pattern that indicates the end of the main return
    last_good_end = -1
    for i in range(len(lines_before_export) - 1, -1, -1):
        line = lines_before_export[i]
        if line.strip() == '};' or line.strip() == '}' or '  );' in line or '\t);' in line:
            # Check if this is after the visual editor section
            # Look for context to make sure this is the right closing
            joined_content = '\n'.join(lines_before_export[:i+1])
            if 'visual-editor-container' in joined_content or 'className="app-container"' in joined_content:
                last_good_end = i
                break
    
    if last_good_end != -1:
        # Keep content up to and including the last good line, then add export
        corrected_lines = lines_before_export[:last_good_end + 1]
        corrected_content = '\n'.join(corrected_lines) + '\n\nexport default App;\n'
        
        with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'w', encoding='utf-8') as f:
            f.write(corrected_content)
        
        print("Fixed the file by properly truncating at the correct function end.")
    else:
        print("Could not identify the correct end of the component")
else:
    print("Could not find export statement")