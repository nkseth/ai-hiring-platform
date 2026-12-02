'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Undo,
  Redo,
  Code
} from 'lucide-react';

// HTML Sanitization function to remove dangerous content and theme-breaking styles
const sanitizeHTML = (html: string): string => {
  // Create a temporary DOM element to parse the HTML
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;

  // Remove all script tags and their content
  const scripts = tempDiv.querySelectorAll('script');
  scripts.forEach(script => script.remove());

  // Remove dangerous attributes
  const dangerousAttributes = ['onload', 'onerror', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'onchange', 'onsubmit'];
  const allElements = tempDiv.querySelectorAll('*');
  
  allElements.forEach(element => {
    // Remove dangerous event handler attributes
    dangerousAttributes.forEach(attr => {
      if (element.hasAttribute(attr)) {
        element.removeAttribute(attr);
      }
    });

    // Remove or sanitize style attributes that could break theming
    if (element.hasAttribute('style')) {
      const styleAttr = element.getAttribute('style') || '';
      const sanitizedStyle = sanitizeStyleAttribute(styleAttr);
      if (sanitizedStyle) {
        element.setAttribute('style', sanitizedStyle);
      } else {
        element.removeAttribute('style');
      }
    }

    // Remove class attributes that might interfere with theming (optional)
    // You might want to be more selective about which classes to remove
    if (element.hasAttribute('class')) {
      const classAttr = element.getAttribute('class') || '';
      const sanitizedClass = classAttr
        .split(' ')
        .filter(className => !className.includes('color') && !className.includes('theme'))
        .join(' ');
      if (sanitizedClass) {
        element.setAttribute('class', sanitizedClass);
      } else {
        element.removeAttribute('class');
      }
    }
  });

  // Remove any remaining dangerous elements
  const dangerousTags = ['iframe', 'object', 'embed', 'form', 'input', 'textarea', 'select', 'button'];
  dangerousTags.forEach(tag => {
    const elements = tempDiv.querySelectorAll(tag);
    elements.forEach(element => element.remove());
  });

  return tempDiv.innerHTML;
};

// Sanitize CSS style attribute
const sanitizeStyleAttribute = (style: string): string => {
  if (!style) return '';
  
  // Split style into individual properties
  const properties = style.split(';');
  const allowedProperties = [];
  
  for (const property of properties) {
    const [key, value] = property.split(':').map(s => s.trim());
    if (!key || !value) continue;
    
    // Block color-related properties that could interfere with theming
    const colorProperties = [
      'color', 'background-color', 'background', 'border-color', 
      'outline-color', 'text-shadow', 'box-shadow'
    ];
    
    // Block dangerous properties
    const dangerousProperties = [
      'position', 'z-index', 'display', 'visibility', 'opacity'
    ];
    
    if (!colorProperties.includes(key.toLowerCase()) && 
        !dangerousProperties.includes(key.toLowerCase()) &&
        !value.toLowerCase().includes('javascript') &&
        !value.toLowerCase().includes('expression') &&
        !value.toLowerCase().includes('url(')) {
      allowedProperties.push(`${key}: ${value}`);
    }
  }
  
  return allowedProperties.join('; ');
};

interface HTMLEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minHeight?: string;
  onVariableInsert?: (variable: string) => void;
}

export function HTMLEditor({
  value,
  onChange,
  placeholder = 'Start typing...',
  minHeight = '200px',
  onVariableInsert
}: HTMLEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const savedRangeRef = useRef<Range | null>(null);

  useEffect(() => {
    setIsLoaded(true);
  }, []);

  // Update editor content when value prop changes
  useEffect(() => {
    if (editorRef.current && isLoaded) {
      // Only update if the content is actually different
      const currentContent = editorRef.current.innerHTML;
      if (currentContent !== value && value !== undefined) {
        editorRef.current.innerHTML = value;
      }
    }
  }, [value, isLoaded]);

  // Save selection/cursor position when editor loses focus
  const saveSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
  };

  // Restore selection/cursor position
  const restoreSelection = () => {
    if (savedRangeRef.current && editorRef.current) {
      const selection = window.getSelection();
      if (selection) {
        try {
          selection.removeAllRanges();
          selection.addRange(savedRangeRef.current);
        } catch (e) {
          // If the saved range is no longer valid, place cursor at end
          const range = document.createRange();
          range.selectNodeContents(editorRef.current);
          range.collapse(false);
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
    }
  };

  const handleInput = useCallback(() => {
    if (editorRef.current) {
      let content = editorRef.current.innerHTML;
      // Sanitize content on every input change to prevent malicious content
      content = sanitizeHTML(content);
      
      // Update the editor with sanitized content if it changed
      if (editorRef.current.innerHTML !== content) {
        editorRef.current.innerHTML = content;
      }
      
      onChange(content);
    }
  }, [onChange]);

  const handleBlur = () => {
    saveSelection();
  };

  const handleFocus = () => {
    // Small delay to ensure focus is complete
    setTimeout(() => {
      restoreSelection();
    }, 10);
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    
    // Get the pasted content
    const clipboardData = e.clipboardData;
    const pastedHTML = clipboardData.getData('text/html');
    const pastedText = clipboardData.getData('text/plain');
    
    // Prefer HTML content if available, otherwise use plain text
    let contentToInsert = pastedHTML || pastedText;
    
    // Sanitize the content before inserting
    if (pastedHTML) {
      contentToInsert = sanitizeHTML(contentToInsert);
    } else {
      // For plain text, escape HTML characters to prevent injection
      contentToInsert = pastedText
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
      
      // Convert line breaks to <br> tags for HTML display
      contentToInsert = contentToInsert.replace(/\n/g, '<br>');
    }
    
    // Insert the sanitized content at cursor position
    if (editorRef.current) {
      editorRef.current.focus();
      restoreSelection();
      
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        
        // Create a document fragment from the sanitized HTML
        const template = document.createElement('template');
        template.innerHTML = contentToInsert;
        const fragment = template.content;
        
        range.insertNode(fragment);
        
        // Move cursor to end of inserted content
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
        
        saveSelection();
        handleInput();
      }
    }
  };

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    handleInput();
  };

  // Enhanced variable insertion that works at cursor position
  const insertVariable = useCallback((variable: string) => {
    if (!editorRef.current) return;

    // Focus the editor, then restore previous selection
    editorRef.current.focus(); // Focus first

    // RESTORE cursor position (very important!)
    restoreSelection();

    // Now perform the insert at the restored cursor/caret
    const selection = window.getSelection();

    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);

      // Create text node for the variable
      const textNode = document.createTextNode(variable + ' ');

      range.deleteContents();
      range.insertNode(textNode);

      // Move cursor after the inserted text
      range.setStartAfter(textNode);
      range.setEndAfter(textNode);
      selection.removeAllRanges();
      selection.addRange(range);

      // Save cursor-after state
      saveSelection();
    } else {
      // Last resort: append to end
      const textNode = document.createTextNode(variable + ' ');
      editorRef.current.appendChild(textNode);

      // Move cursor to end
      const range = document.createRange();
      range.setStartAfter(textNode);
      range.setEndAfter(textNode);
      selection?.removeAllRanges();
      selection?.addRange(range);
      saveSelection();
    }

    handleInput();
  }, [handleInput]);

  // Code block functionality
  const insertCodeBlock = () => {
    if (editorRef.current) {
      editorRef.current.focus();
      const selection = window.getSelection();

      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const selectedText = range.toString();

        // Create code block element
        const codeBlock = document.createElement('pre');
        const codeElement = document.createElement('code');

        // Add classes for styling
        codeBlock.className = 'code-block';
        codeElement.className = 'code-content';

        // Set content - use selected text or placeholder
        codeElement.textContent = selectedText || 'Enter your code here...';
        codeBlock.appendChild(codeElement);

        // Insert the code block
        range.deleteContents();
        range.insertNode(codeBlock);

        // Add a line break after the code block for better UX
        const lineBreak = document.createElement('br');
        range.setStartAfter(codeBlock);
        range.insertNode(lineBreak);

        // Position cursor after the code block
        range.setStartAfter(lineBreak);
        range.setEndAfter(lineBreak);
        selection.removeAllRanges();
        selection.addRange(range);

        // If there was no selected text, select the placeholder text for easy replacement
        if (!selectedText) {
          const newRange = document.createRange();
          newRange.selectNodeContents(codeElement);
          selection.removeAllRanges();
          selection.addRange(newRange);
        }
      } else {
        // Fallback: append to end if no selection
        const codeBlock = document.createElement('pre');
        const codeElement = document.createElement('code');
        codeBlock.className = 'code-block';
        codeElement.className = 'code-content';
        codeElement.textContent = 'Enter your code here...';
        codeBlock.appendChild(codeElement);
        editorRef.current.appendChild(codeBlock);

        // Select the placeholder text
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(codeElement);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }

      handleInput();
    }
  };

  // Note: Image insertion functionality commented out for security
  // const insertImage = () => { ... }

  // Expose insertVariable method to parent component
  useEffect(() => {
    if (onVariableInsert) {
      // Store the insert function in a way the parent can access it
      (window as any).insertVariableToEditor = insertVariable;
    }
  }, [onVariableInsert, insertVariable]);

  const formatHeading = (level: number) => {
    execCommand('formatBlock', `h${level}`);
  };

  if (!isLoaded) {
    return (
      <div className='rounded-md border'>
        <div className='flex flex-wrap items-center gap-1 border-b p-2'>
          <div className='bg-muted h-8 w-20 animate-pulse rounded' />
          <div className='bg-muted h-8 w-20 animate-pulse rounded' />
          <div className='bg-muted h-8 w-20 animate-pulse rounded' />
        </div>
        <div
          className='bg-muted animate-pulse rounded-b-md'
          style={{ minHeight }}
        />
      </div>
    );
  }

  return (
    <div className='rounded-md border'>
      {/* Toolbar */}
      <div className='flex flex-wrap items-center gap-1 border-b p-2'>
        <div className='flex items-center gap-1'>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => formatHeading(1)}
            className='h-8 px-2'
          >
            H1
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => formatHeading(2)}
            className='h-8 px-2'
          >
            H2
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => formatHeading(3)}
            className='h-8 px-2'
          >
            H3
          </Button>
          {/* <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => execCommand('formatBlock', 'p')}
            className='h-8 px-2'
          >
            <Type className='h-4 w-4' />
          </Button> */}
        </div>

        <Separator orientation='vertical' className='h-6' />

        <div className='flex items-center gap-1'>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => execCommand('bold')}
            className='h-8 px-2'
          >
            <Bold className='h-4 w-4' />
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => execCommand('italic')}
            className='h-8 px-2'
          >
            <Italic className='h-4 w-4' />
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => execCommand('underline')}
            className='h-8 px-2'
          >
            <Underline className='h-4 w-4' />
          </Button>
        </div>

        <Separator orientation='vertical' className='h-6' />

        <div className='flex items-center gap-1'>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => execCommand('insertUnorderedList')}
            className='h-8 px-2'
          >
            <List className='h-4 w-4' />
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => execCommand('insertOrderedList')}
            className='h-8 px-2'
          >
            <ListOrdered className='h-4 w-4' />
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={insertCodeBlock}
            className='h-8 px-2'
            title='Insert code block'
          >
            <Code className='h-4 w-4' />
          </Button>
        </div>

        <Separator orientation='vertical' className='h-6' />

        <div className='flex items-center gap-1'>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => execCommand('justifyLeft')}
            className='h-8 px-2'
          >
            <AlignLeft className='h-4 w-4' />
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => execCommand('justifyCenter')}
            className='h-8 px-2'
          >
            <AlignCenter className='h-4 w-4' />
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => execCommand('justifyRight')}
            className='h-8 px-2'
          >
            <AlignRight className='h-4 w-4' />
          </Button>
        </div>
{/* 
        <Button
          type='button'
          variant='ghost'
          size='sm'
          onClick={insertImage}
          className='h-8 px-2'
          title='Insert Image'
        >
          <ImageIcon className='h-4 w-4' />
        </Button> */}

        <Separator orientation='vertical' className='h-6' />

        <div className='flex items-center gap-1'>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => execCommand('undo')}
            className='h-8 px-2'
          >
            <Undo className='h-4 w-4' />
          </Button>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={() => execCommand('redo')}
            className='h-8 px-2'
          >
            <Redo className='h-4 w-4' />
          </Button>
        </div>
      </div>

      {/* Editor */}
      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onBlur={handleBlur}
        onFocus={handleFocus}
        onPaste={handlePaste}
        className='prose prose-sm job-description-content max-w-none overflow-y-auto p-4 focus:outline-none'
        style={{ minHeight, maxHeight: '300px' }}
        data-placeholder={placeholder}
        suppressContentEditableWarning={true}
      />

      <style jsx>{`
        [contenteditable]:empty:before {
          content: attr(data-placeholder);
          color: #9ca3af;
          pointer-events: none;
        }

        .code-block {
          background-color: #f8f9fa;
          border: 1px solid #e9ecef;
          border-radius: 6px;
          padding: 12px;
          margin: 8px 0;
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          font-size: 14px;
          line-height: 1.4;
          overflow-x: auto;
          white-space: pre;
        }

        .code-content {
          background: none;
          border: none;
          padding: 0;
          margin: 0;
          font-family: inherit;
          font-size: inherit;
          line-height: inherit;
          color: #333;
        }

        /* Dark mode support */
        @media (prefers-color-scheme: dark) {
          .code-block {
            background-color: #1e1e1e;
            border-color: #333;
          }

          .code-content {
            color: #d4d4d4;
          }
        }
      `}</style>
    </div>
  );
}
