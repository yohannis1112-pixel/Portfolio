"use client";
 
import { useEffect, useState } from "react";
import { getCVs, deleteCV, toggleCVActive } from "@/actions/cv";
import { CV } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Trash2, FileText, CheckCircle, Download } from "lucide-react";
import { CVUploader } from "@/components/admin/CVUploader";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";
import { cn } from "@/lib/utils";
 
export default function AdminCVPage() {
  const [items, setItems] = useState<CV[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingItem, setDeletingItem] = useState<CV | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { addToast } = useToast();
 
  const loadItems = async () => {
    setLoading(true);
    const data = await getCVs();
    setItems(data);
    setLoading(false);
  };
 
  useEffect(() => {
    loadItems();
  }, []);
 
  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      await deleteCV(deletingItem.id);
      addToast({
        type: "success",
        title: "CV deleted",
        description: `"${deletingItem.title}" has been removed.`,
      });
      setDeletingItem(null);
      loadItems();
    } catch (error) {
      addToast({
        type: "error",
        title: "Delete failed",
        description:
          error instanceof Error ? error.message : "Could not delete CV.",
      });
    } finally {
      setDeleting(false);
    }
  };
 
  const handleToggleActive = async (item: CV, isActive: boolean) => {
    try {
      await toggleCVActive(item.id, isActive);
      addToast({
        type: "success",
        title: "Active CV updated",
        description: `"${item.title}" is now your active CV.`,
      });
      loadItems();
    } catch (error) {
      addToast({
        type: "error",
        title: "Update failed",
        description:
          error instanceof Error ? error.message : "Could not update active CV.",
      });
    }
  };
 
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">CV Management</h1>
        <p className="text-muted-foreground">Upload and manage your CV files.</p>
      </div>
 
      <CVUploader onSuccess={loadItems} />
 
      <div className="space-y-4">
        <h3 className="font-semibold">Uploaded CVs</h3>
        {items.map((item) => (
          <Card key={item.id} className={cn(item.isActive && "border-primary ring-1 ring-primary")}>
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <FileText className="h-8 w-8 text-muted-foreground" />
                <div>
                  <h4 className="font-medium flex items-center gap-2">
                    {item.title}
                    {item.isActive && (
                      <span className="flex items-center gap-1 text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full uppercase font-bold">
                        <CheckCircle className="h-2 w-2" /> Active
                      </span>
                    )}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    File: {item.fileName} • {new Date(item.uploadedAt).toLocaleDateString()} • {item.fileSize} KB
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {!item.isActive && (
                  <Button variant="outline" size="sm" onClick={() => handleToggleActive(item, true)}>
                    Set Active
                  </Button>
                )}
                <Button variant="outline" size="sm" asChild>
                  <a href={`/api/cv/download/${item.id}`} download={item.fileName} target="_blank" rel="noopener noreferrer">
                    <Download className="h-4 w-4" />
                  </a>
                </Button>
                <Button variant="outline" size="sm" className="text-red-500 hover:text-red-600" onClick={() => setDeletingItem(item)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {items.length === 0 && (
          <p className="text-center py-8 text-muted-foreground border border-dashed rounded-lg">
            No CVs uploaded yet.
          </p>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deletingItem}
        onClose={() => setDeletingItem(null)}
        onConfirm={handleConfirmDelete}
        title="Delete CV"
        description={`Are you sure you want to delete "${deletingItem?.title ?? ""}"? This action cannot be undone.`}
        confirmText="Delete"
        loading={deleting}
      />
    </div>
  );
}