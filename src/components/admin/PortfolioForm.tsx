"use client";
 
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { uploadDirectToCloudinary } from "@/lib/cloudinary-direct";
import { createPortfolioItem, updatePortfolioItem } from "@/actions/portfolio";
import { Loader2 } from "lucide-react";
import { PortfolioItem } from "@prisma/client";
import { useToast } from "@/components/ui/ToastProvider";
 
const schema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  category: z.string().min(1, "Category is required"),
  mediaUrl: z.string().optional(),
  mediaType: z.enum(["image", "video"]),
  thumbnailUrl: z.string().optional(),
  featured: z.boolean().default(false),
  order: z.number().default(0),
});
 
type FormData = z.infer<typeof schema>;
 
interface PortfolioFormProps {
  initialData?: PortfolioItem;
  onSuccess: () => void;
}
 
export function PortfolioForm({ initialData, onSuccess }: PortfolioFormProps) {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState("");
  const [uploadedFile, setUploadedFile] = useState<{ url: string; type: string } | null>(null);
  const [useUrl, setUseUrl] = useState(false);
  const { addToast } = useToast();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: initialData ? {
      title: initialData.title,
      description: initialData.description || undefined,
      category: initialData.category,
      mediaUrl: initialData.mediaUrl,
      mediaType: initialData.mediaType as "image" | "video",
      thumbnailUrl: initialData.thumbnailUrl || undefined,
      featured: initialData.featured,
      order: initialData.order,
    } : {
      mediaType: "image",
      featured: false,
      order: 0,
    },
  });

  const mediaType = watch("mediaType");

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) {
      addToast({
        type: "warning",
        title: `File too large (${(file.size / 1024 / 1024).toFixed(0)}MB)`,
        description:
          'Cloudinary free tier limit is 100MB.\nCompress the video with HandBrake or use the "Paste URL" option.',
        duration: 7000,
      });
      e.target.value = "";
      return;
    }

    const resourceType = file.type.startsWith("video/") ? "video" : "image";
    const isLargeImage = resourceType === "image" && file.size > 10 * 1024 * 1024;

    setUploading(true);
    setUploadProgress(0);
    setUploadStatus(isLargeImage ? "Compressing image..." : "Uploading...");
    try {
      const result = await uploadDirectToCloudinary(file, resourceType, (progress) => {
        setUploadStatus("Uploading...");
        setUploadProgress(progress.percent);
      });
      setValue("mediaUrl", result.url);
      setValue("mediaType", result.resourceType === "video" ? "video" : "image");
      setUploadedFile({ url: result.url, type: result.resourceType });
      addToast({
        type: "success",
        title: "Media uploaded",
        description: `${file.name} uploaded successfully.`,
      });
    } catch (error) {
      addToast({
        type: "error",
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setUploading(false);
      setUploadProgress(0);
      setUploadStatus("");
    }
  };

  const handleThumbnailUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadProgress(0);
    try {
      const result = await uploadDirectToCloudinary(file, "image", (progress) => {
        setUploadProgress(progress.percent);
      });
      setValue("thumbnailUrl", result.url);
      addToast({
        type: "success",
        title: "Thumbnail uploaded",
        description: "Video thumbnail is ready.",
      });
    } catch (error) {
      addToast({
        type: "error",
        title: "Thumbnail upload failed",
        description: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };
 
  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      if (initialData) {
        await updatePortfolioItem(initialData.id, data);
      } else {
        await createPortfolioItem(data);
      }
      addToast({
        type: "success",
        title: initialData ? "Portfolio item updated" : "Portfolio item created",
        description: `"${data.title}" has been saved.`,
      });
      onSuccess();
    } catch (error) {
      addToast({
        type: "error",
        title: "Save failed",
        description: error instanceof Error ? error.message : "Unknown error",
      });
    } finally {
      setLoading(false);
    }
  };
 
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-foreground mb-1">Title</label>
        <Input {...register("title")} placeholder="Item title" />
        {errors.title && <p className="text-sm text-destructive mt-1">{errors.title.message}</p>}
      </div>
  
      <div>
        <label className="block text-sm font-medium text-foreground mb-1">Description</label>
        <Textarea {...register("description")} placeholder="Description (optional)" />
      </div>
  
      <div>
        <label className="block text-sm font-medium text-foreground mb-1">Category</label>
        <Input {...register("category")} placeholder="e.g. Photo, Video, 3D" />
        {errors.category && <p className="text-sm text-destructive mt-1">{errors.category.message}</p>}
      </div>
  
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Media Type</label>
          <select
            {...register("mediaType")}
            className="flex h-10 w-full rounded-md border border-input bg-background text-foreground px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="image" className="bg-popover text-popover-foreground">Image</option>
            <option value="video" className="bg-popover text-popover-foreground">Video</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Order</label>
          <Input type="number" {...register("order", { valueAsNumber: true })} />
        </div>
      </div>
  
      {/* Media Upload Section */}
      <div>
        <label className="block text-sm font-medium text-foreground mb-2">Media</label>

        {/* Toggle */}
        <div className="flex gap-2 mb-3">
          <button
            type="button"
            onClick={() => setUseUrl(false)}
            className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
              !useUrl 
                ? "bg-primary text-primary-foreground border-primary" 
                : "border-input text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            Upload File
          </button>
          <button
            type="button"
            onClick={() => setUseUrl(true)}
            className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
              useUrl 
                ? "bg-primary text-primary-foreground border-primary" 
                : "border-input text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            Paste URL (for large videos)
          </button>
        </div>

        {useUrl ? (
          <div className="space-y-1">
            <Input
              placeholder="Paste direct video/image URL here..."
              defaultValue={initialData?.mediaUrl || ""}
              onChange={(e) => {
                setValue("mediaUrl", e.target.value);
                if (e.target.value) {
                  setUploadedFile({ url: e.target.value, type: mediaType });
                }
              }}
            />
            <p className="text-xs text-muted-foreground">
              For videos over 100MB: Upload to Google Drive → Share → Copy link, or use a direct Cloudinary URL.
            </p>
          </div>
        ) : (
          <>
            <Input
              type="file"
              accept={mediaType === "video" ? "video/*" : "image/*"}
              onChange={handleFileUpload}
              disabled={uploading}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Max 100MB. For larger files use "Paste URL" option.
            </p>
            {uploading && (
              <div className="mt-2 space-y-1">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {uploadStatus || (uploadProgress < 100 ? "Uploading to Cloudinary..." : "Processing...")}
                  </span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">Do not close this page.</p>
              </div>
            )}
            {uploadedFile && !useUrl && (
              <div className="mt-3">
                <p className="text-sm text-green-600 dark:text-green-400 font-medium">✓ File uploaded successfully</p>
                {uploadedFile.type === "image" ? (
                  <img src={uploadedFile.url} alt="Preview" className="mt-2 h-32 rounded-lg object-cover border border-border" />
                ) : (
                  <video src={uploadedFile.url} controls className="mt-2 h-32 rounded-lg border border-border" />
                )}
              </div>
            )}
          </>
        )}
      </div>
      
      {mediaType === "video" && (
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Thumbnail Upload (optional)</label>
          <Input
            type="file"
            accept="image/*"
            onChange={handleThumbnailUpload}
            disabled={uploading}
          />
        </div>
      )}
  
      <div className="flex items-center gap-2 pt-1">
        <input 
          type="checkbox" 
          {...register("featured")} 
          id="featured" 
          className="h-4 w-4 rounded border-input bg-background text-primary focus:ring-ring cursor-pointer" 
        />
        <label htmlFor="featured" className="text-sm font-medium text-foreground cursor-pointer">
          Featured Item
        </label>
      </div>
  
      <Button type="submit" className="w-full mt-4" disabled={loading || uploading}>
        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {initialData ? "Update Item" : "Create Item"}
      </Button>
    </form>
  );
}
