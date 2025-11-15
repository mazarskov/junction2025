import { Home } from 'lucide-react';
import { Button } from './ui/button';

interface TopBarProps {
  onGoToLanding: () => void;
}

export function TopBar({ onGoToLanding }: TopBarProps) {
  return (
    <div className="h-14 border-b border-neutral-800 bg-neutral-900 flex items-center px-6">
      <Button variant="ghost" onClick={onGoToLanding} className="gap-2 hover:bg-neutral-800 text-neutral-100">
        <Home className="h-4 w-4" />
        Home
      </Button>
      <div className="flex-1 flex justify-center">
        <h1 className="text-neutral-100">CISO Trust Brief</h1>
      </div>
      <div className="w-24"></div>
    </div>
  );
}