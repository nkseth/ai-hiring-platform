'use client';

import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useTranslation } from '@/components/providers/i18n-provider';
import Image from 'next/image';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { 
  Plus, 
  Trash2, 
  Edit3,
  Circle,
  AlertCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { toast } from 'sonner';
import { 
  getTodos, 
  createTodo, 
  updateTodo, 
  deleteTodo,
  TodoItem
} from '@/lib/actions/dashboard';

// Expandable Description Component
interface ExpandableDescriptionProps {
  description: string;
  completed: boolean;
}

function ExpandableDescription({ description, completed }: ExpandableDescriptionProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const maxLength = 100;
  const shouldTruncate = description.length > maxLength;
  const displayText = isExpanded ? description : description.slice(0, maxLength);

  return (
    <div className="space-y-2">
      <p className={`text-sm leading-relaxed ${
        completed 
          ? 'line-through text-muted-foreground/70' 
          : 'text-muted-foreground'
      }`}>
        {displayText}
        {shouldTruncate && !isExpanded && '...'}
      </p>
      
      {shouldTruncate && (
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-xs text-primary hover:text-primary/80 hover:bg-primary/10"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded ? (
            <>
              <ChevronUp className="w-3 h-3 mr-1" />
              Show Less
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3 mr-1" />
              Show More
            </>
          )}
        </Button>
      )}
    </div>
  );
}

interface TodoComponentProps {
  className?: string;
}

export function TodoComponent({ className }: TodoComponentProps) {
  const { t } = useTranslation();
  const [todos, setTodos] = useState<TodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<TodoItem | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [todoToDelete, setTodoToDelete] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: ''
  });

  const fetchTodos = async () => {
    try {
      setLoading(true);
      const result = await getTodos();
      
      if ('error' in result && result.error) {
        setError(result.message);
        setTodos([]);
      } else {
        const todoList = result as { data: TodoItem[]; totalCount: number; organizationId: number; organizationName: string };
        setTodos(todoList.data || []);
        setError(null);
      }
    } catch (err) {
      setError('Failed to fetch todos');
      setTodos([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTodos();
  }, []);

  const resetForm = () => {
    setFormData({
      title: '',
      description: ''
    });
    setEditingTodo(null);
  };

  const openEditDialog = (todo: TodoItem) => {
    setEditingTodo(todo);
    setFormData({
      title: todo.title,
      description: todo.description || ''
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast.error(t('todo.pleaseEnterTitle'));
      return;
    }

    try {
      const todoData = {
        title: formData.title.trim(),
        description: formData.description.trim() || undefined
      };

      if (editingTodo) {
        // Optimistic update for editing
        const updatedTodos = todos.map(t => 
          t.id === editingTodo.id ? { ...t, ...todoData, updatedAt: new Date().toISOString() } : t
        );
        setTodos(updatedTodos);
        
        const result = await updateTodo(editingTodo.id, todoData);
        if ('error' in result && result.error) {
          fetchTodos();
          toast.error(result.message);
          return;
        }
        toast.success(t('todo.todoUpdatedSuccess'));
      } else {
        const result = await createTodo(todoData);
        if ('error' in result && result.error) {
          toast.error(result.message);
          return;
        }
        
        const newTodo = result as TodoItem;
        setTodos(prevTodos => [newTodo, ...prevTodos]);
        toast.success(t('todo.todoCreatedSuccess'));
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (err) {
      toast.error(t('todo.failedToSaveTodo'));
    }
  };

  const handleToggleComplete = async (todo: TodoItem) => {
    // Optimistic update
    const updatedTodos = todos.map(t => 
      t.id === todo.id ? { ...t, completed: !t.completed } : t
    );
    setTodos(updatedTodos);

    try {
      const result = await updateTodo(todo.id, { completed: !todo.completed });
      if ('error' in result && result.error) {
        setTodos(todos);
        toast.error(result.message);
        return;
      }
      
      toast.success(
        todo.completed ? t('todo.todoMarkedIncomplete') : t('todo.todoMarkedComplete')
      );
    } catch (err) {
      setTodos(todos);
      toast.error(t('todo.failedToUpdateTodo'));
    }
  };

  const handleDelete = async (todoId: string) => {
    setTodoToDelete(todoId);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!todoToDelete) return;

    const originalTodos = [...todos];
    const updatedTodos = todos.filter(t => t.id !== todoToDelete);
    setTodos(updatedTodos);

    try {
      const result = await deleteTodo(todoToDelete);
      if ('error' in result && result.error) {
        setTodos(originalTodos);
        toast.error(result.message);
        return;
      }
      
      toast.success(t('todo.todoDeletedSuccess'));
    } catch (err) {
      setTodos(originalTodos);
      toast.error(t('todo.failedToDeleteTodo'));
    } finally {
      setDeleteConfirmOpen(false);
      setTodoToDelete(null);
    }
  };

  if (loading) {
    return <TodoSkeleton />;
  }

  if (error) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>{t('todo.todoList')}</CardTitle>
          <CardDescription>{t('todo.manageDailyTasks')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">{error}</p>
              <Button onClick={fetchTodos} variant="outline" className="mt-4">
                {t('todo.tryAgain')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`${className} overflow-hidden flex flex-col h-full border-border/50 shadow-sm`}>
      <CardHeader className="border-b border-border/40 flex-shrink-0 py-3 px-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CardTitle className="text-base font-semibold text-foreground">
              {t('todo.myTasks')}
            </CardTitle>
            {todos.length > 0 && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="px-2 py-0.5 bg-muted rounded-full font-medium">
                  {todos.filter(t => !t.completed).length} active
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center justify-center">
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 rounded-full hover:bg-muted"
                  onClick={() => {
                    resetForm();
                    setIsDialogOpen(true);
                  }}
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>
                    {editingTodo ? t('todo.editTodo') : t('todo.createNewTodo')}
                  </DialogTitle>
                  <DialogDescription>
                    {editingTodo ? t('todo.updateTodoItem') : t('todo.addNewTask')}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="title">{t('todo.titleRequired')}</Label>
                      <Input
                        id="title"
                        value={formData.title}
                        onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                        placeholder={t('todo.enterTodoTitle')}
                        required
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="description">{t('todo.description')}</Label>
                      <Textarea
                        id="description"
                        value={formData.description}
                        onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                        placeholder={t('todo.enterDescription')}
                        rows={3}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      {t('todo.cancel')}
                    </Button>
                    <Button type="submit">
                      {editingTodo ? t('todo.update') : t('todo.createNewTodo')}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden p-0 flex flex-col">
        {todos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 px-6">
            <Image 
              src="/no-records.svg" 
              alt="No todos" 
              width={100} 
              height={100}
              className="mb-4 opacity-80"
            />
            <div className="text-center space-y-2">
              <h3 className="font-medium text-base">{t('todo.noTodosYet')}</h3>
              <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                {t('todo.startOrganizing')}
              </p>
            </div>
            <Button 
              onClick={() => {
                resetForm();
                setIsDialogOpen(true);
              }}
              size="sm"
              className="bg-primary hover:bg-primary/90 mt-4"
            >
              <Plus className="w-4 h-4 mr-2" />
              {t('todo.createTodo')}
            </Button>
          </div>
        ) : (
          <>
            <div className="max-h-[400px] overflow-y-auto flex-1">
              <div className="space-y-2 p-3">
              {todos.map((todo) => (
                <div
                  key={todo.id}
                  className={`group relative rounded-lg border transition-all duration-200 ${
                    todo.completed 
                      ? 'bg-muted/30 border-transparent opacity-70' 
                      : 'bg-card border-border/40 hover:border-primary/20 hover:shadow-sm'
                  }`}
                >
                  <div className="p-3">
                    <div className="flex items-start gap-3">
                      {/* Simple Circle Checkbox */}
                      <div className="relative flex-shrink-0 mt-0.5">
                        <button
                          onClick={() => handleToggleComplete(todo)}
                          className={`h-5 w-5 rounded-full border transition-all duration-200 cursor-pointer flex items-center justify-center ${
                            todo.completed 
                              ? 'bg-primary border-primary text-primary-foreground' 
                              : 'border-muted-foreground/40 hover:border-primary/70 bg-transparent'
                          }`}
                        >
                          {todo.completed && (
                            <div className="w-2.5 h-2.5 bg-current rounded-full" />
                          )}
                        </button>
                      </div>
                      
                      {/* Enhanced Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0 space-y-1">
                            {/* Bigger Title */}
                            <h4 className={`font-medium text-sm leading-tight ${
                              todo.completed 
                                ? 'line-through text-muted-foreground' 
                                : 'text-foreground'
                            }`}>
                              {todo.title}
                            </h4>
                            
                            {/* Enhanced Description with Truncation */}
                            {todo.description && (
                              <div className="text-xs text-muted-foreground">
                                <ExpandableDescription 
                                  description={todo.description} 
                                  completed={todo.completed}
                                />
                              </div>
                            )}
                            
                            {/* Simple Metadata Row - Only Date */}
                            {todo.createdAt && (
                              <div className="flex items-center gap-3 pt-0.5">
                                <span className="text-[10px] text-muted-foreground/60">
                                  {format(new Date(todo.createdAt), 'MMM d')}
                                </span>
                              </div>
                            )}
                          </div>
                          
                          {/* Enhanced Action Buttons */}
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all duration-200">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
                              onClick={() => openEditDialog(todo)}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              onClick={() => handleDelete(todo.id)}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              </div>
            </div>
          </>
        )}
      </CardContent>

      {/* Custom Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <div className="w-8 h-8 bg-destructive/10 rounded-full flex items-center justify-center">
                <Trash2 className="w-4 h-4 text-destructive" />
              </div>
              Delete Todo
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this todo? This action cannot be undone and will permanently remove the todo from your list.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setDeleteConfirmOpen(false);
              setTodoToDelete(null);
            }}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Todo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function TodoSkeleton() {
  return (
    <Card className="overflow-hidden flex flex-col h-full">
      <CardHeader className="border-b border-primary/10 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-lg" />
            <div>
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-4 w-32 mt-2" />
            </div>
          </div>
          <Skeleton className="h-12 w-12 rounded-xl" />
        </div>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        <div className="space-y-3 p-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="relative rounded-xl border-2 bg-background/80 p-5">
              <div className="flex items-start gap-4">
                <Skeleton className="h-6 w-6 rounded-full flex-shrink-0 mt-1" />
                <div className="flex-1 space-y-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <div className="flex items-center gap-3 pt-1">
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-8 w-8 rounded-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
