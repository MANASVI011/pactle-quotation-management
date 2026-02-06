'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/src/context/AuthContext';
import { Role } from '@/src/types';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getRoleColor, getRoleLabel } from '@/src/lib/permissions';
import { LogOut, Users } from 'lucide-react';

export function TopNav() {
  const router = useRouter();
  const { user, logout, switchRole } = useAuth();

  if (!user) {
    return null;
  }

  const roles: Role[] = ['manager', 'sales_rep', 'viewer'];
  const initials = user.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  return (
    <header className="border-b border-border bg-background/80 backdrop-blur">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <h1 className="text-xl font-bold text-foreground">Pactle</h1>
          <nav className="hidden md:flex gap-6">
            <button
              onClick={() => router.push('/quotations')}
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition"
            >
              Quotations
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <div className={`px-3 py-1 rounded-full text-xs font-semibold border ${getRoleColor(user.role)}`}>
            {getRoleLabel(user.role)}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary/10 text-primary">{initials}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div>
                  <p className="font-semibold text-foreground">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />

              <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground px-2 py-2 flex gap-2">
                <Users className="w-4 h-4" />
                Switch Role
              </DropdownMenuLabel>
              {roles.map((role) => (
                <DropdownMenuItem
                  key={role}
                  onClick={() => switchRole(role)}
                  className={user.role === role ? 'bg-accent' : ''}
                >
                  <span className="capitalize">{getRoleLabel(role)}</span>
                  {user.role === role && <span className="ml-auto text-xs font-semibold">✓</span>}
                </DropdownMenuItem>
              ))}

              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => {
                logout();
                window.location.href = '/login';
              }}>
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
