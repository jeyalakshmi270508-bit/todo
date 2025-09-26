'use client';

import { useState, useEffect, useTransition } from 'react';
import type { Goal } from '@/types';
import { getAffirmationAction } from '@/app/actions';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Flame, Plus, Sparkles, Target, Trash2 } from 'lucide-react';
import { Skeleton } from './ui/skeleton';

const GOALS_STORAGE_KEY = 'goalgetter-goals';
const STREAK_STORAGE_KEY = 'goalgetter-streak';
const COMPLETION_DATE_KEY = 'goalgetter-completion-date';

export default function GoalGetterClient() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [newGoal, setNewGoal] = useState('');
  const [affirmation, setAffirmation] = useState<string>('Set your first goal for the day!');
  const [streak, setStreak] = useState(0);
  const [lastCompletionDate, setLastCompletionDate] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const getLocalDateString = (date: Date): string => {
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  };

  useEffect(() => {
    try {
      const storedGoals = localStorage.getItem(GOALS_STORAGE_KEY);
      if (storedGoals) {
        setGoals(JSON.parse(storedGoals));
      }

      const storedStreak = localStorage.getItem(STREAK_STORAGE_KEY);
      const storedDate = localStorage.getItem(COMPLETION_DATE_KEY);

      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      
      const todayStr = getLocalDateString(today);
      const yesterdayStr = getLocalDateString(yesterday);

      if (storedDate && storedDate !== todayStr && storedDate !== yesterdayStr) {
        setStreak(0);
        localStorage.setItem(STREAK_STORAGE_KEY, '0');
      } else if (storedStreak) {
        setStreak(parseInt(storedStreak, 10));
      }

      if (storedDate) {
        setLastCompletionDate(storedDate);
      }
    } catch (error) {
      console.error("Failed to access localStorage:", error);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(GOALS_STORAGE_KEY, JSON.stringify(goals));
      } catch (error) {
        console.error("Failed to save goals to localStorage:", error);
      }
    }
  }, [goals, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      try {
        localStorage.setItem(STREAK_STORAGE_KEY, streak.toString());
        if (lastCompletionDate) {
          localStorage.setItem(COMPLETION_DATE_KEY, lastCompletionDate);
        }
      } catch (error) {
        console.error("Failed to save streak data to localStorage:", error);
      }
    }
  }, [streak, lastCompletionDate, isLoaded]);

  const handleAddGoal = () => {
    if (!newGoal.trim()) return;

    const newGoalItem: Goal = {
      id: Date.now(),
      text: newGoal.trim(),
      completed: false,
    };
    setGoals((prevGoals) => [...prevGoals, newGoalItem]);
    
    startTransition(async () => {
      const result = await getAffirmationAction({ dailyGoal: newGoal.trim() });
      if (result.affirmation) {
        setAffirmation(result.affirmation);
      } else if (result.error) {
        toast({
          variant: "destructive",
          title: "Affirmation Error",
          description: result.error,
        });
      }
    });

    setNewGoal('');
  };
  
  const handleDeleteGoal = (id: number) => {
    setGoals(goals.filter(goal => goal.id !== id));
  };


  const handleToggleGoal = (id: number) => {
    let completedGoalText = '';
    const updatedGoals = goals.map((goal) => {
      if (goal.id === id) {
        if (!goal.completed) {
            completedGoalText = goal.text;
        }
        return { ...goal, completed: !goal.completed };
      }
      return goal;
    });

    setGoals(updatedGoals);
    
    const allCompleted = updatedGoals.length > 0 && updatedGoals.every(g => g.completed);
    if (allCompleted) {
        const todayStr = getLocalDateString(new Date());
        if (lastCompletionDate !== todayStr) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = getLocalDateString(yesterday);

            if (lastCompletionDate === yesterdayStr) {
                setStreak(s => s + 1);
            } else {
                setStreak(1);
            }
            setLastCompletionDate(todayStr);
        }
    }

    if (completedGoalText) {
        startTransition(async () => {
            const result = await getAffirmationAction({ dailyGoal: `I just completed my goal: ${completedGoalText}` });
            if (result.affirmation) {
                setAffirmation(result.affirmation);
            }
        });
    }
  };

  if (!isLoaded) {
    return (
        <div className="space-y-8 w-full">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-48 w-full" />
        </div>
    );
  }

  return (
    <div className="w-full space-y-8 pb-12">
      <header className="text-center">
        <h1 className="font-headline text-4xl sm:text-5xl font-bold flex items-center justify-center gap-3">
          <Target className="w-10 h-10 text-primary" />
          GoalGetter
        </h1>
        <p className="text-muted-foreground mt-2">
          Set your daily goals and stay motivated.
        </p>
      </header>

      <Card className="bg-primary/10 border-primary/20 shadow-lg">
        <CardContent className="p-6 flex flex-col sm:flex-row items-center gap-6">
          <div className="flex items-center gap-3">
            <Flame className="w-10 h-10 text-primary drop-shadow-md" />
            <div>
              <p className="text-2xl font-bold">{streak}</p>
              <p className="text-sm text-muted-foreground -mt-1">Day Streak</p>
            </div>
          </div>
          <Separator orientation="vertical" className="h-12 hidden sm:block bg-primary/20" />
           <div className="flex items-start gap-4 flex-1">
            <Sparkles className="w-5 h-5 text-primary mt-1 flex-shrink-0"/>
            {isPending && !affirmation ? (
                <Skeleton className="h-5 w-3/4" />
            ) : (
                <p className="text-foreground/90 italic">
                  {affirmation}
                </p>
            )}
           </div>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Today's Work Objectives</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 mb-4">
            <Input
              type="text"
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddGoal()}
              placeholder="Add a new goal..."
              className="bg-background"
              aria-label="New goal input"
            />
            <Button onClick={handleAddGoal} size="icon" aria-label="Add goal">
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-3">
            {goals.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">
                No goals set for today. Let's add one!
                </p>
            ) : (
              goals.map((goal, index) => (
                <div
                  key={goal.id}
                  className={cn("flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-muted/50", goal.completed && 'animate-complete-flash')}
                >
                  <Checkbox
                    id={`goal-${goal.id}`}
                    checked={goal.completed}
                    onCheckedChange={() => handleToggleGoal(goal.id)}
                    aria-labelledby={`goal-label-${goal.id}`}
                  />
                  <label
                    id={`goal-label-${goal.id}`}
                    htmlFor={`goal-${goal.id}`}
                    className={cn(
                      "flex-1 text-sm font-medium cursor-pointer",
                      goal.completed && "line-through text-muted-foreground"
                    )}
                  >
                    {goal.text}
                  </label>
                  <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full" onClick={() => handleDeleteGoal(goal.id)} aria-label={`Delete goal: ${goal.text}`}>
                    <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive"/>
                  </Button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
