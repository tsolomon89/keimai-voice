import { useEffect, useState, useCallback } from 'react';
import { Card, Button } from '@keimai/ui';
import { X, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { api } from '../../api/client';
import { Job } from '@keimai/shared';

interface JobProgressModalProps {
  job: Job;
  title?: string;
  onClose: () => void;
  onComplete?: () => void;
}

export const JobProgressModal = ({
  job: initialJob,
  title = 'Processing',
  onClose,
  onComplete,
}: JobProgressModalProps) => {
  const [job, setJob] = useState<Job>(initialJob);
  const [wsConnection, setWsConnection] = useState<WebSocket | null>(null);

  useEffect(() => {
    // Connect to WebSocket for progress updates
    const ws = api.jobs.connect((updatedJob: Job) => {
      if (updatedJob.id === initialJob.id) {
        setJob(updatedJob);

        if (updatedJob.status === 'completed') {
          ws.close();
          onComplete?.();
        } else if (updatedJob.status === 'failed') {
          ws.close();
        }
      }
    });

    setWsConnection(ws);

    return () => {
      ws.close();
    };
  }, [initialJob.id, onComplete]);

  const handleCancel = useCallback(() => {
    wsConnection?.close();
    onClose();
  }, [wsConnection, onClose]);

  const isComplete = job.status === 'completed';
  const isFailed = job.status === 'failed';
  const isProcessing = job.status === 'processing' || job.status === 'pending';

  const statusMessage = job.result?.message || (
    isComplete ? 'Complete!' :
    isFailed ? 'Processing failed' :
    'Processing...'
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-full max-w-md p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium text-on-surface">{title}</h2>
          {!isProcessing && (
            <button
              onClick={handleCancel}
              className="p-1 text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-on-surface-variant">{statusMessage}</span>
            <span className="text-on-surface font-mono">{Math.round(job.progress)}%</span>
          </div>
          <div className="h-2 bg-surface-container-high rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                isFailed ? 'bg-error' : isComplete ? 'bg-tertiary' : 'bg-primary'
              }`}
              style={{ width: `${job.progress}%` }}
            />
          </div>
        </div>

        {/* Status Icon */}
        <div className="flex items-center justify-center py-4">
          {isProcessing && (
            <Loader2 size={48} className="text-primary animate-spin" />
          )}
          {isComplete && (
            <CheckCircle size={48} className="text-tertiary" />
          )}
          {isFailed && (
            <AlertCircle size={48} className="text-error" />
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2">
          {isProcessing ? (
            <Button variant="ghost" onClick={handleCancel} disabled>
              Cancel
            </Button>
          ) : (
            <Button variant="primary" onClick={onClose}>
              {isComplete ? 'Done' : 'Close'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
};

JobProgressModal.displayName = 'JobProgressModal';
