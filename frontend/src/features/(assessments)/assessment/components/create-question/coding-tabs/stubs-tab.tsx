'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Plus, Trash2, Edit, Check, ChevronsUpDown } from 'lucide-react';
import { FormField } from '@/components/form-field';
import { PROGRAMMING_LANGUAGES } from '@/types/assessment';
import { QuestionFormData, FormErrors } from '@/types/question';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/components/providers/i18n-provider';

interface StubsTabProps {
  formData: QuestionFormData;
  setFormData: (data: QuestionFormData) => void;
  errors: FormErrors;
}

const STUB_TEMPLATES = {
  1: `# Python
def solution():
    # Write your code here
    pass

# Example usage
# result = solution()
# print(result)`,
  2: `// Java
public class Solution {
    public static void main(String[] args) {
        // Write your code here
    }
}`,
  3: `// C++
#include <iostream>
using namespace std;

int main() {
    // Write your code here
    return 0;
}`,
  4: `// C
#include <stdio.h>

int main() {
    // Write your code here
    return 0;
}`,
  5: `<?php
// PHP
// Write your code here
?>`,
  6: `// Node.js
function solution() {
    // Write your code here
}

// Example usage
// const result = solution();
// console.log(result);`,
  7: `# Perl
#!/usr/bin/perl
use strict;
use warnings;

# Write your code here`,
  8: `# Ruby
def solution
    # Write your code here
end

# Example usage
# result = solution()
# puts result`,
  9: `# R
solution <- function() {
    # Write your code here
}

# Example usage
# result <- solution()
# print(result)`,
  10: `-- Lua
function solution()
    -- Write your code here
end

-- Example usage
-- result = solution()
-- print(result)`,
  11: `// JavaScript
function solution() {
    // Write your code here
}

// Example usage
// const result = solution();
// console.log(result);`,
  12: `// C#
using System;

class Program {
    static void Main() {
        // Write your code here
    }
}`
};

export function StubsTab({ formData, setFormData, errors }: StubsTabProps) {
  const { t } = useTranslation();
  const [selectedLanguage, setSelectedLanguage] = useState<string>('');
  const [stubCode, setStubCode] = useState<string>('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [open, setOpen] = useState(false);

  const codingData = formData.coding || {
    sample_test_cases: [],
    constraints: '',
    input_description: '',
    output_description: '',
    tags: '',
    stubs: []
  };

  const updateCodingData = (updates: any) => {
    setFormData({
      ...formData,
      coding: { ...codingData, ...updates }
    });
  };

  const handleLanguageSelect = (languageId: string) => {
    setSelectedLanguage(languageId);
    setStubCode(
      STUB_TEMPLATES[parseInt(languageId) as keyof typeof STUB_TEMPLATES] ||
        '// Write your code here'
    );
    setOpen(false);
  };

  const addOrUpdateStub = () => {
    if (!selectedLanguage || !stubCode.trim()) {
      alert(t('questions.codingForm.stubs.selectLanguageAndCode'));
      return;
    }

    // Check if stub for this language already exists (only when adding new)
    if (editingIndex === null) {
      const existingStub = codingData.stubs.find(
        (stub) => stub.language_id === selectedLanguage
      );
      if (existingStub) {
        alert(t('questions.codingForm.stubs.languageExists'));
        return;
      }
    }

    const stubData = {
      language_id: selectedLanguage,
      code: stubCode
    };

    let updatedStubs;
    if (editingIndex !== null) {
      // Update existing stub
      updatedStubs = [...codingData.stubs];
      updatedStubs[editingIndex] = stubData;
    } else {
      // Add new stub
      updatedStubs = [...codingData.stubs, stubData];
    }

    updateCodingData({ stubs: updatedStubs });

    // Reset form
    setSelectedLanguage('');
    setStubCode('');
    setEditingIndex(null);
  };

  const editStub = (index: number) => {
    const stub = codingData.stubs[index];
    setSelectedLanguage(stub.language_id);
    setStubCode(stub.code);
    setEditingIndex(index);
  };

  const deleteStub = (index: number) => {
    const updatedStubs = codingData.stubs.filter((_, i) => i !== index);
    updateCodingData({ stubs: updatedStubs });

    // Reset form if editing this stub
    if (editingIndex === index) {
      setSelectedLanguage('');
      setStubCode('');
      setEditingIndex(null);
    }
  };

  const cancelEdit = () => {
    setSelectedLanguage('');
    setStubCode('');
    setEditingIndex(null);
  };

  const getLanguageName = (languageId: string) => {
    const language = PROGRAMMING_LANGUAGES.find(
      (lang) => lang.id === parseInt(languageId)
    );
    return language ? language.name : 'Unknown';
  };

  const getAvailableLanguages = () => {
    if (editingIndex !== null) {
      // When editing, show all languages
      return PROGRAMMING_LANGUAGES;
    }
    // When adding new, exclude already used languages
    const usedLanguageIds = codingData.stubs.map((stub) =>
      parseInt(stub.language_id)
    );
    return PROGRAMMING_LANGUAGES.filter(
      (lang) => !usedLanguageIds.includes(lang.id)
    );
  };

  return (
    <div className='space-y-6'>
      {/* Add/Edit Stub Form */}
      <Card className='border-2 border-dashed'>
        <CardContent className='p-4'>
          <div className='space-y-4'>
            <div className='flex items-center justify-between'>
              <Label className='text-sm font-medium'>
                {editingIndex !== null ? 'Edit Code Stub' : 'Add Code Stub'}
              </Label>
              {editingIndex !== null && (
                <Button
                  onClick={cancelEdit}
                  size='sm'
                  variant='ghost'
                  className='h-7 text-xs'
                >
                  Cancel
                </Button>
              )}
            </div>

            <div className='space-y-3'>
              <div>
                <Label className='mb-2 block text-sm font-medium'>
                  Programming Language
                </Label>
                <Popover open={open} onOpenChange={setOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant='outline'
                      role='combobox'
                      aria-expanded={open}
                      className='h-9 w-full justify-between'
                    >
                      {selectedLanguage
                        ? getLanguageName(selectedLanguage)
                        : 'Select language...'}
                      <ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className='w-full p-0'>
                    <Command>
                      <CommandInput placeholder='Search language...' />
                      <CommandList>
                        <CommandEmpty>No language found.</CommandEmpty>
                        <CommandGroup>
                          {getAvailableLanguages().map((language) => (
                            <CommandItem
                              key={language.id}
                              value={language.name}
                              onSelect={() =>
                                handleLanguageSelect(language.id.toString())
                              }
                            >
                              <Check
                                className={cn(
                                  'mr-2 h-4 w-4',
                                  selectedLanguage === language.id.toString()
                                    ? 'opacity-100'
                                    : 'opacity-0'
                                )}
                              />
                              {language.name}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              <FormField
                label='Code Template'
                name='stub_code'
                value={stubCode}
                onChange={setStubCode}
                type='textarea'
                placeholder='Enter your code template...'
                rows={8}
                required
              />

              <Button
                onClick={addOrUpdateStub}
                size='sm'
                className='w-full gap-2'
                disabled={!selectedLanguage || !stubCode.trim()}
              >
                <Plus className='h-3 w-3' />
                {editingIndex !== null ? 'Update Stub' : 'Add Stub'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Existing Stubs */}
      <div className='space-y-4'>
        <Label className='text-sm font-medium'>Added Code Stubs</Label>

        <div className='space-y-2'>
          {codingData.stubs.map((stub, index) => (
            <Card key={index} className='border'>
              <CardContent className='p-3'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-2'>
                    <Badge variant='outline' className='text-xs'>
                      {getLanguageName(stub.language_id)}
                    </Badge>
                    <span className='text-muted-foreground text-xs'>
                      {stub.code.split('\n').length} lines
                    </span>
                  </div>

                  <div className='flex items-center gap-1'>
                    <Button
                      onClick={() => editStub(index)}
                      size='sm'
                      variant='ghost'
                      className='text-muted-foreground hover:text-foreground h-6 w-6 p-0'
                    >
                      <Edit className='h-3 w-3' />
                    </Button>
                    <Button
                      onClick={() => deleteStub(index)}
                      size='sm'
                      variant='ghost'
                      className='text-destructive hover:bg-destructive/10 h-6 w-6 p-0'
                    >
                      <Trash2 className='h-3 w-3' />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {codingData.stubs.length === 0 && (
            <Card className='border-dashed'>
              <CardContent className='flex flex-col items-center justify-center py-6'>
                <p className='text-muted-foreground text-sm'>
                  No code stubs added yet. Use the form above to add your first
                  stub.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
