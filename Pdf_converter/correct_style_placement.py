import sys
sys.stdout.reconfigure(encoding='utf-8')

with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the visual editor section and properly insert the style tag inside it
# First, let's extract the style content
style_start_pos = content.find('<style>{`')
style_end_pos = content.find('`}</style>', style_start_pos)

if style_start_pos != -1 and style_end_pos != -1:
    style_content = content[style_start_pos:style_end_pos + len('`}</style>')]
    
    # Remove the style content from its current incorrect position
    content_without_style = content[:style_start_pos] + content[style_end_pos + len('`}</style>`'):]

    # Find the visual editor container and insert the style tag inside it
    visual_editor_start = content_without_style.find('<div className="visual-editor-container">')
    if visual_editor_start != -1:
        # Find the end of the opening tag
        opening_tag_end = content_without_style.find('>', visual_editor_start)
        if opening_tag_end != -1:
            # Insert the style tag right after the opening tag
            corrected_content = (content_without_style[:opening_tag_end + 1] + 
                               style_content + 
                               content_without_style[opening_tag_end + 1:])
            
            # Write the corrected content back to the file
            with open(r'c:\Users\JEEVARANJANI NAGARAJ\Desktop\prj\Pdf_converter\Frontend\src\App.js', 'w', encoding='utf-8') as f:
                f.write(corrected_content)
            
            print("Corrected the style tag placement inside the visual editor container!")
        else:
            print("Could not find the end of the opening tag")
    else:
        print("Could not find visual editor container")
else:
    print("Could not find the style content")