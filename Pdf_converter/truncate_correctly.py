import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the export statement
export_pos = content.find('export default App;')
if export_pos != -1:
    # Look for the last proper closing of a JSX element before the export
    # Find the content before export
    before_export = content[:export_pos]
    
    # Find the last occurrence of '});' which should close the main return statement
    last_return_close = before_export.rfind('  );')
    if last_return_close == -1:
        last_return_close = before_export.rfind('\t);')  # Check for tab-indented
    if last_return_close == -1:
        last_return_close = before_export.rfind(');')  # Check for any )
    
    if last_return_close != -1:
        # Find the end of that line
        next_newline = before_export.find('\n', last_return_close)
        if next_newline == -1:
            next_newline = len(before_export)
        
        # The correct content is everything up to the end of the return statement, then the export
        corrected_content = before_export[:next_newline] + '\n\nexport default App;\n'
        
        # Write the corrected content back
        with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'w', encoding='utf-8') as f:
            f.write(corrected_content)
        
        print("Fixed the file by properly truncating before the export statement.")
    else:
        print("Could not find the end of the return statement")
else:
    print("Could not find export default statement")