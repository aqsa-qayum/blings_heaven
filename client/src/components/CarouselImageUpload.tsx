import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { X, Upload, Loader2, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CarouselSlide {
  url: string;
  title: string;
  subtitle: string;
}

interface CarouselImageUploadProps {
  value: CarouselSlide[];
  onChange: (slides: CarouselSlide[]) => void;
}

export function CarouselImageUpload({ value, onChange }: CarouselImageUploadProps) {
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const fileInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const { toast } = useToast();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        variant: "destructive",
        title: "Invalid file type",
        description: "Please upload an image file",
      });
      return;
    }

    setUploadingIndex(index);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Upload failed');
      
      const data = await response.json();
      
      const newSlides = [...value];
      newSlides[index] = { ...newSlides[index], url: data.url };
      onChange(newSlides);
      
      toast({
        title: "Upload successful",
        description: "Image uploaded successfully",
      });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        variant: "destructive",
        title: "Upload failed",
        description: "Failed to upload image. Please try again.",
      });
    } finally {
      setUploadingIndex(null);
      if (fileInputRefs.current[index]) {
        fileInputRefs.current[index]!.value = '';
      }
    }
  };

  const handleAddSlide = () => {
    onChange([...value, { url: "", title: "", subtitle: "" }]);
  };

  const handleRemoveSlide = (index: number) => {
    const newSlides = value.filter((_, i) => i !== index);
    onChange(newSlides);
  };

  const handleUpdateSlide = (index: number, field: keyof CarouselSlide, newValue: string) => {
    const newSlides = [...value];
    newSlides[index] = { ...newSlides[index], [field]: newValue };
    onChange(newSlides);
  };

  return (
    <div className="space-y-4">
      {value.map((slide, index) => (
        <Card key={index}>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <input
                    ref={(el) => (fileInputRefs.current[index] = el)}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileSelect(e, index)}
                    className="hidden"
                    data-testid={`input-carousel-image-${index}`}
                  />
                  
                  {slide.url ? (
                    <div className="relative group">
                      <img
                        src={slide.url}
                        alt={slide.title || `Slide ${index + 1}`}
                        className="w-40 h-24 object-cover rounded-md border"
                        data-testid={`img-carousel-preview-${index}`}
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="absolute bottom-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => fileInputRefs.current[index]?.click()}
                        data-testid={`button-change-carousel-image-${index}`}
                      >
                        Change
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRefs.current[index]?.click()}
                      disabled={uploadingIndex === index}
                      className="w-40 h-24"
                      data-testid={`button-upload-carousel-image-${index}`}
                    >
                      {uploadingIndex === index ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 mr-2" />
                          Upload Image
                        </>
                      )}
                    </Button>
                  )}
                </div>

                <div className="flex-1 space-y-3">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">
                      Title
                    </label>
                    <Input
                      placeholder="e.g., Welcome to Blings Heaven"
                      value={slide.title}
                      onChange={(e) => handleUpdateSlide(index, 'title', e.target.value)}
                      data-testid={`input-carousel-title-${index}`}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">
                      Subtitle
                    </label>
                    <Input
                      placeholder="e.g., Discover our luxury collection"
                      value={slide.subtitle}
                      onChange={(e) => handleUpdateSlide(index, 'subtitle', e.target.value)}
                      data-testid={`input-carousel-subtitle-${index}`}
                    />
                  </div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveSlide(index)}
                  className="flex-shrink-0"
                  data-testid={`button-remove-carousel-${index}`}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={handleAddSlide}
        className="w-full"
        data-testid="button-add-carousel-slide"
      >
        <Plus className="w-4 h-4 mr-2" />
        Add Carousel Slide
      </Button>
    </div>
  );
}
