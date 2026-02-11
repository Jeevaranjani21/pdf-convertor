import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the position of 'export default App;' and everything before it
export_pos = content.find('export default App;')
if export_pos != -1:
    # Find the actual end of the component function before the export statement
    # Look for the last closing brace of the main function before export
    content_before_export = content[:export_pos]
    
    # Find the last function closing brace before the export
    # This should be the closing of the main App function
    last_brace_pos = content_before_export.rfind('}')
    
    if last_brace_pos != -1:
        # The correct content should be everything up to and including the last brace,
        # plus the export statement
        corrected_content = content_before_export[:last_brace_pos+1] + '\n\nexport default App;\n'
        
        # Write the corrected content back
        with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'w', encoding='utf-8') as f:
            f.write(corrected_content)
        
        print("Fixed the file by properly trimming content after the component function.")
    else:
        print("Could not find the closing brace of the component function")
else:
    print("Could not find 'export default App;' in the file")