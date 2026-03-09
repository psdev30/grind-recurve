/**
 * DataBackup.tsx
 *
 * Provides Export and Import buttons that let the user download a JSON snapshot
 * of all their review progress and later restore it. This is a critical safety
 * feature — it means users can preserve their data if they clear browser storage,
 * switch devices, or want to share progress between machines before Supabase sync
 * is fully set up.
 *
 * Export flow:
 *   1. Wraps the current reviewDataMap in an envelope object with a version number
 *      and timestamp for future compatibility.
 *   2. Serialises the envelope to indented JSON.
 *   3. Creates a Blob, constructs a temporary object URL, programmatically clicks
 *      a hidden <a> element to trigger the browser's download dialog, then revokes
 *      the URL to free memory.
 *   4. Shows a success toast.
 *
 * Import flow:
 *   1. Programmatically creates a hidden <input type="file"> and clicks it to open
 *      the native file picker (restricted to .json files).
 *   2. On file selection, reads the file as text, parses the JSON, and validates
 *      that it has the expected `data` field.
 *   3. If valid, calls onImport with the parsed reviewDataMap. The parent store
 *      handles merging or replacing the in-memory and Supabase data.
 *   4. Shows a success toast with the count of restored problems, or an error toast
 *      if the file is malformed.
 *
 * Note on the download filename:
 *   The filename uses "grind75" rather than "grind-recurve" — this is a historical
 *   artefact from an earlier name of the project.
 *
 * Used in: Header.tsx
 */

import { Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ReviewData } from '@/lib/spacedRepetition';

/**
 * Props for DataBackup.
 *
 * @prop reviewDataMap - The complete map of { [problemId]: ReviewData } from the store.
 *                       This is serialised as the payload of the exported JSON file.
 * @prop onImport      - Called with the parsed reviewDataMap after a successful import.
 *                       The parent (Index.tsx) is responsible for persisting the data
 *                       to the store and optionally to Supabase.
 */
interface DataBackupProps {
  reviewDataMap: Record<number, ReviewData>;
  onImport: (data: Record<number, ReviewData>) => void;
}

/**
 * DataBackup
 *
 * Renders two ghost buttons (Export / Import) that handle all file I/O logic
 * internally. No file picker UI is shown permanently — the native OS dialog is
 * triggered programmatically on button click.
 */
export const DataBackup = ({ reviewDataMap, onImport }: DataBackupProps) => {
  /**
   * handleExport
   *
   * Serialises the current review data to a timestamped JSON file and triggers
   * a browser download. The envelope schema is:
   *   {
   *     version: 1,           // Schema version for future migration support
   *     exportedAt: ISO string, // When the backup was created
   *     data: { [id]: ReviewData } // The actual problem progress
   *   }
   *
   * The download is performed by dynamically creating an <a> element, setting
   * its href to an object URL, and simulating a click. This is the standard
   * browser pattern for programmatic downloads and works across all modern browsers.
   * The object URL is revoked immediately after the click to release memory.
   */
  const handleExport = () => {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      data: reviewDataMap,
    };

    // Convert to a nicely formatted JSON string (2-space indent for human readability)
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    // Create and click a temporary anchor element to trigger the download dialog
    const a = document.createElement('a');
    a.href = url;
    // Filename includes the current date (YYYY-MM-DD) for easy identification
    a.download = `grind75-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    // Release the object URL to avoid a memory leak
    URL.revokeObjectURL(url);

    toast.success('Backup exported!');
  };

  /**
   * handleImport
   *
   * Opens the native file picker via a hidden <input type="file"> element,
   * reads the selected file, validates its structure, and hands the parsed
   * data to the parent via onImport.
   *
   * Validation: only checks that `parsed.data` is a non-null object. A more
   * thorough schema validator could be added here if backward compatibility
   * for multiple backup versions becomes necessary.
   *
   * Error handling: any parse failure or structural mismatch is caught and
   * surfaced as a user-facing error toast rather than a thrown exception.
   */
  const handleImport = () => {
    // Create a hidden file input restricted to JSON files
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';

    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return; // User dismissed the picker without selecting a file

      try {
        const text = await file.text();
        const parsed = JSON.parse(text);

        // Basic structural validation: the backup must have a `data` object
        if (parsed.data && typeof parsed.data === 'object') {
          onImport(parsed.data);
          toast.success('Backup imported!', {
            // Show how many problem records were loaded for user confidence
            description: `Loaded ${Object.keys(parsed.data).length} problem reviews.`,
          });
        } else {
          throw new Error('Invalid backup format');
        }
      } catch (err) {
        // Catches both JSON.parse failures and our manual validation throw
        toast.error('Import failed', {
          description: 'Invalid backup file format.',
        });
      }
    };

    // Programmatically click the hidden input to open the OS file picker
    input.click();
  };

  return (
    <div className="flex items-center gap-2">
      {/* Export — downloads the current reviewDataMap as a JSON file */}
      <Button variant="ghost" size="sm" onClick={handleExport} className="text-muted-foreground">
        <Download className="w-4 h-4 mr-2" />
        Export
      </Button>
      {/* Import — opens the file picker and loads a previously exported backup */}
      <Button variant="ghost" size="sm" onClick={handleImport} className="text-muted-foreground">
        <Upload className="w-4 h-4 mr-2" />
        Import
      </Button>
    </div>
  );
};
