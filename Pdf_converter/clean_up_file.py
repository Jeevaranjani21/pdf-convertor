import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the correct end of the main return statement (should be around line 663 based on earlier findings)
# The file should end with export default App; and nothing after that
end_of_code = content.rfind('export default App;')
if end_of_code != -1:
    # Everything after 'export default App;' should be cleaned up
    correct_content = content[:end_of_code + len('export default App;')]
    
    # Add a newline at the end if not present
    if not correct_content.endswith('\n'):
        correct_content += '\n'
    
    # Write the corrected content back
    with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'w', encoding='utf-8') as f:
        f.write(correct_content)
    
    print("Cleaned up the file by removing orphaned closing tags at the end.")
else:
    print("Could not find 'export default App;' in the file")