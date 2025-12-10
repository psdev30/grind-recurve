import { Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ReviewData } from '@/lib/spacedRepetition';

interface DataBackupProps {
  reviewDataMap: Record<number, ReviewData>;
  onImport: (data: Record<number, ReviewData>) => void;
}

export const DataBackup = ({ reviewDataMap, onImport }: DataBackupProps) => {
  const handleExport = () => {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      data: reviewDataMap,
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grind75-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast.success('Backup exported!');
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        
        if (parsed.data && typeof parsed.data === 'object') {
          onImport(parsed.data);
          toast.success('Backup imported!', {
            description: `Loaded ${Object.keys(parsed.data).length} problem reviews.`,
          });
        } else {
          throw new Error('Invalid backup format');
        }
      } catch (err) {
        toast.error('Import failed', {
          description: 'Invalid backup file format.',
        });
      }
    };
    
    input.click();
  };

  return (
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="sm" onClick={handleExport} className="text-muted-foreground">
        <Download className="w-4 h-4 mr-2" />
        Export
      </Button>
      <Button variant="ghost" size="sm" onClick={handleImport} className="text-muted-foreground">
        <Upload className="w-4 h-4 mr-2" />
        Import
      </Button>
    </div>
  );
};
