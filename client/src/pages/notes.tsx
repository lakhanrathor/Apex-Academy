import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FileText, Download, Eye, Loader2, AlertCircle } from "lucide-react";
import { subjects } from "@/data/educational-content";
import type { HandwrittenNote } from "@shared/schema";

export default function Notes() {
  const [selectedSubject, setSelectedSubject] = useState<string>("all");
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [loadingFiles, setLoadingFiles] = useState<{[key: string]: boolean}>({});
  const [fileErrors, setFileErrors] = useState<{[key: string]: boolean}>({});

  const { data: notes, isLoading } = useQuery<HandwrittenNote[]>({
    queryKey: ["/api/handwritten-notes"],
  });

  // Filter notes based on selected filters
  const filteredNotes = notes?.filter((note) => {
    if (selectedSubject && selectedSubject !== "all" && note.subject !== selectedSubject) return false;
    if (selectedClass && selectedClass !== "all" && note.class.toString() !== selectedClass) return false;
    return true;
  });

  const classes = Array.from({ length: 7 }, (_, i) => i + 6);

  // Helper function to determine file type
  const getFileType = (fileUrl: string): string => {
    const url = fileUrl.toLowerCase();
    
    // Handle data URLs (base64 encoded files)
    if (url.startsWith('data:')) {
      if (url.startsWith('data:application/pdf')) return 'pdf';
      if (url.startsWith('data:application/vnd.openxmlformats-officedocument.wordprocessingml.document') || 
          url.startsWith('data:application/msword')) return 'docx';
      if (url.startsWith('data:text/')) return 'text';
      if (url.startsWith('data:image/')) return 'image';
      return 'unknown';
    }
    
    // Handle regular file URLs with extensions
    if (url.endsWith('.pdf')) return 'pdf';
    if (url.endsWith('.docx') || url.endsWith('.doc')) return 'docx';
    if (url.endsWith('.txt')) return 'text';
    if (url.endsWith('.jpg') || url.endsWith('.jpeg') || url.endsWith('.png') || url.endsWith('.gif')) return 'image';
    return 'unknown';
  };

  // Helper function to handle PDF loading
  const handlePdfLoad = (noteId: string) => {
    setLoadingFiles(prev => ({ ...prev, [noteId]: false }));
    setFileErrors(prev => ({ ...prev, [noteId]: false }));
  };

  // Helper function to handle PDF error
  const handlePdfError = (noteId: string) => {
    setLoadingFiles(prev => ({ ...prev, [noteId]: false }));
    setFileErrors(prev => ({ ...prev, [noteId]: true }));
  };

  // Helper function to start loading
  const handlePdfStart = (noteId: string) => {
    setLoadingFiles(prev => ({ ...prev, [noteId]: true }));
    setFileErrors(prev => ({ ...prev, [noteId]: false }));
  };

  // Helper function to convert data URL to blob URL for better browser compatibility
  const convertDataUrlToBlobUrl = (dataUrl: string): string => {
    if (!dataUrl.startsWith('data:')) return dataUrl;
    
    try {
      // Extract the base64 data and mime type
      const [header, data] = dataUrl.split(',');
      const mimeType = header.match(/data:([^;]+)/)?.[1] || 'application/octet-stream';
      
      // Convert base64 to binary
      const byteCharacters = atob(data);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      
      // Create blob and return blob URL
      const blob = new Blob([byteArray], { type: mimeType });
      return URL.createObjectURL(blob);
    } catch (error) {
      console.error('Failed to convert data URL to blob URL:', error);
      return dataUrl; // Fallback to original
    }
  };

  return (
    <div className="min-h-screen py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-foreground mb-4" data-testid="text-notes-title">
            Handwritten Notes
          </h1>
          <p className="text-lg text-muted-foreground" data-testid="text-notes-subtitle">
            Access handwritten notes and study materials for all subjects
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <Select onValueChange={setSelectedSubject} data-testid="select-notes-subject">
            <SelectTrigger className="sm:w-48">
              <SelectValue placeholder="All Subjects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Subjects</SelectItem>
              {subjects.map((subject) => (
                <SelectItem key={subject} value={subject}>
                  {subject}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select onValueChange={setSelectedClass} data-testid="select-notes-class">
            <SelectTrigger className="sm:w-32">
              <SelectValue placeholder="All Classes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {classes.map((cls) => (
                <SelectItem key={cls} value={cls.toString()}>
                  Class {cls}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {(selectedSubject !== "all" || selectedClass !== "all") && (
            <Button
              variant="outline"
              onClick={() => {
                setSelectedSubject("all");
                setSelectedClass("all");
              }}
              data-testid="button-clear-filters"
            >
              Clear Filters
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="space-y-2">
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-32 bg-muted rounded mb-4"></div>
                  <div className="h-3 bg-muted rounded w-full mb-2"></div>
                  <div className="h-3 bg-muted rounded w-2/3"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredNotes && filteredNotes.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredNotes.map((note) => (
              <Card key={note.id} className="hover:shadow-md transition-shadow" data-testid={`card-note-${note.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold mb-2" data-testid={`text-note-title-${note.id}`}>
                        {note.title}
                      </h3>
                      <div className="flex flex-wrap gap-2 mb-2">
                        <Badge variant="secondary" data-testid={`badge-note-subject-${note.id}`}>
                          {note.subject}
                        </Badge>
                        <Badge data-testid={`badge-note-class-${note.id}`}>
                          Class {note.class}
                        </Badge>
                      </div>
                    </div>
                    <FileText className="w-6 h-6 text-muted-foreground" />
                  </div>
                </CardHeader>
                <CardContent>
                  {(note.thumbnailUrl || note.fileUrl) && (
                    <div className="mb-4">
                      {note.fileUrl?.toLowerCase().endsWith('.pdf') ? (
                        <div className="bg-muted rounded-lg p-4 text-center cursor-pointer hover:bg-muted/80 transition-colors" onClick={() => {
                          if (note.fileUrl.startsWith('data:')) {
                            // For data URLs, open blob URL directly
                            const blobUrl = convertDataUrlToBlobUrl(note.fileUrl);
                            window.open(blobUrl, '_blank');
                          } else {
                            // For regular URLs, use PDF.js viewer
                            const pdfViewerUrl = `https://mozilla.github.io/pdf.js/web/viewer.html?file=${encodeURIComponent(note.fileUrl)}`;
                            window.open(pdfViewerUrl, '_blank');
                          }
                        }}>
                          <FileText className="w-12 h-12 mx-auto mb-2 text-primary" />
                          <p className="text-sm font-medium">PDF Document</p>
                          <p className="text-xs text-muted-foreground">Click to view</p>
                        </div>
                      ) : (
                        <img 
                          src={note.thumbnailUrl || note.fileUrl} 
                          alt={note.title}
                          className="w-full h-32 object-cover rounded-lg border cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => window.open(note.fileUrl, '_blank')}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          data-testid={`img-note-preview-${note.id}`}
                        />
                      )}
                    </div>
                  )}
                  
                  {note.description && (
                    <p className="text-muted-foreground text-sm mb-4 line-clamp-2" data-testid={`text-note-description-${note.id}`}>
                      {note.description}
                    </p>
                  )}
                  
                  <div className="flex gap-2">
                    {note.fileUrl && (
                      <>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm" className="flex-1" data-testid={`button-view-note-${note.id}`}>
                              <Eye className="w-4 h-4 mr-2" />
                              View
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
                            <DialogHeader>
                              <DialogTitle>{note.title}</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4">
                              <div className="flex flex-wrap gap-2">
                                <Badge variant="secondary">{note.subject}</Badge>
                                <Badge>Class {note.class}</Badge>
                              </div>
                              
                              {(() => {
                                const fileType = getFileType(note.fileUrl);
                                const isLoading = loadingFiles[note.id];
                                const hasError = fileErrors[note.id];
                                
                                switch (fileType) {
                                  case 'pdf':
                                    return (
                                      <div className="space-y-4">
                                        {/* PDF Controls */}
                                        <div className="flex gap-2 justify-center">
                                          <Button 
                                            onClick={() => {
                                              if (note.fileUrl.startsWith('data:')) {
                                                // For data URLs, open blob URL directly
                                                const blobUrl = convertDataUrlToBlobUrl(note.fileUrl);
                                                window.open(blobUrl, '_blank');
                                              } else {
                                                // For regular URLs, use PDF.js viewer
                                                const pdfViewerUrl = `https://mozilla.github.io/pdf.js/web/viewer.html?file=${encodeURIComponent(note.fileUrl)}`;
                                                window.open(pdfViewerUrl, '_blank');
                                              }
                                            }}
                                            size="sm"
                                            data-testid={`button-view-pdf-${note.id}`}
                                          >
                                            <Eye className="w-4 h-4 mr-2" />
                                            Open in New Tab
                                          </Button>
                                          <Button 
                                            onClick={() => {
                                              const link = document.createElement('a');
                                              link.href = note.fileUrl;
                                              link.download = `${note.title}.pdf`;
                                              link.click();
                                            }}
                                            variant="outline"
                                            size="sm"
                                            data-testid={`button-download-pdf-${note.id}`}
                                          >
                                            <Download className="w-4 h-4 mr-2" />
                                            Download PDF
                                          </Button>
                                        </div>

                                        {/* PDF Preview with PDF.js */}
                                        <div className="relative w-full h-[600px] border rounded-lg overflow-hidden bg-muted">
                                          {isLoading && (
                                            <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
                                              <div className="text-center">
                                                <Loader2 className="w-8 h-8 mx-auto mb-2 animate-spin text-primary" />
                                                <p className="text-sm text-muted-foreground">Loading PDF preview...</p>
                                              </div>
                                            </div>
                                          )}
                                          
                                          {hasError ? (
                                            <div className="flex items-center justify-center h-full">
                                              <div className="text-center p-6">
                                                <AlertCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                                                <h4 className="font-medium mb-2">PDF preview failed to load</h4>
                                                <p className="text-sm text-muted-foreground mb-4">
                                                  The PDF couldn't be displayed. This might be due to browser restrictions or the file format.
                                                </p>
                                                <div className="flex gap-2 justify-center">
                                                  <Button 
                                                    onClick={() => {
                                                      const link = document.createElement('a');
                                                      link.href = note.fileUrl;
                                                      link.download = `${note.title}.pdf`;
                                                      link.click();
                                                    }}
                                                    size="sm"
                                                  >
                                                    <Download className="w-4 h-4 mr-2" />
                                                    Download PDF
                                                  </Button>
                                                  <Button 
                                                    onClick={() => {
                                                      handlePdfStart(note.id);
                                                      // Force reload the iframe
                                                      const iframe = document.getElementById(`pdf-${note.id}`) as HTMLIFrameElement;
                                                      if (iframe) {
                                                        iframe.src = iframe.src;
                                                      }
                                                    }}
                                                    variant="outline"
                                                    size="sm"
                                                  >
                                                    Try Again
                                                  </Button>
                                                </div>
                                              </div>
                                            </div>
                                          ) : (
                                            note.fileUrl.startsWith('data:') ? (
                                              // For data URLs, create a blob and use it directly in iframe
                                              <iframe
                                                id={`pdf-${note.id}`}
                                                src={convertDataUrlToBlobUrl(note.fileUrl)}
                                                title={`PDF Preview: ${note.title}`}
                                                width="100%"
                                                height="100%"
                                                className="rounded-lg border-0 w-full h-full"
                                                onLoad={() => handlePdfLoad(note.id)}
                                                onError={() => handlePdfError(note.id)}
                                                style={{ 
                                                  backgroundColor: '#f9fafb',
                                                  border: 'none',
                                                  minHeight: '600px'
                                                }}
                                                allow="fullscreen"
                                              />
                                            ) : (
                                              // For regular URLs, use PDF.js viewer
                                              <iframe
                                                id={`pdf-${note.id}`}
                                                src={`https://mozilla.github.io/pdf.js/web/viewer.html?file=${encodeURIComponent(note.fileUrl)}`}
                                                title={`PDF Preview: ${note.title}`}
                                                width="100%"
                                                height="100%"
                                                className="rounded-lg border-0 w-full h-full"
                                                onLoad={() => handlePdfLoad(note.id)}
                                                onError={() => handlePdfError(note.id)}
                                                style={{ 
                                                  backgroundColor: '#f9fafb',
                                                  border: 'none',
                                                  minHeight: '600px'
                                                }}
                                                allow="fullscreen"
                                              />
                                            )
                                          )}
                                        </div>
                                      </div>
                                    );

                                  case 'docx':
                                    return (
                                      <div className="space-y-4">
                                        <div className="bg-muted rounded-lg p-6 text-center">
                                          <FileText className="w-16 h-16 mx-auto mb-4 text-primary" />
                                          <h4 className="font-medium mb-2">Word Document (.docx)</h4>
                                          <p className="text-sm text-muted-foreground mb-4">
                                            Word documents cannot be previewed in the browser. Please download the file to view its contents.
                                          </p>
                                          <div className="flex gap-2 justify-center">
                                            <Button 
                                              onClick={() => {
                                                const link = document.createElement('a');
                                                link.href = note.fileUrl;
                                                link.download = `${note.title}.docx`;
                                                link.click();
                                              }}
                                              data-testid={`button-download-docx-${note.id}`}
                                            >
                                              <Download className="w-4 h-4 mr-2" />
                                              Download Document
                                            </Button>
                                            <Button 
                                              onClick={() => window.open(note.fileUrl, '_blank')}
                                              variant="outline"
                                              data-testid={`button-open-docx-${note.id}`}
                                            >
                                              <Eye className="w-4 h-4 mr-2" />
                                              Try to Open
                                            </Button>
                                          </div>
                                        </div>
                                      </div>
                                    );

                                  case 'image':
                                    return (
                                      <div className="space-y-4">
                                        <img 
                                          src={note.fileUrl} 
                                          alt={note.title}
                                          className="w-full rounded-lg border"
                                          onError={(e) => {
                                            e.currentTarget.style.display = 'none';
                                            setFileErrors(prev => ({ ...prev, [note.id]: true }));
                                          }}
                                          onLoad={() => setFileErrors(prev => ({ ...prev, [note.id]: false }))}
                                        />
                                        {hasError && (
                                          <div className="text-center p-6">
                                            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                                            <h4 className="font-medium mb-2">Image not available</h4>
                                            <p className="text-sm text-muted-foreground">
                                              The image couldn't be loaded. Please try downloading the file.
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                    );

                                  default:
                                    return (
                                      <div className="bg-muted rounded-lg p-6 text-center">
                                        <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                                        <h4 className="font-medium mb-2">File Preview</h4>
                                        <p className="text-sm text-muted-foreground mb-4">
                                          This file type cannot be previewed in the browser. Please download the file to view its contents.
                                        </p>
                                        <div className="flex gap-2 justify-center">
                                          <Button 
                                            onClick={() => {
                                              const link = document.createElement('a');
                                              link.href = note.fileUrl;
                                              link.download = note.title;
                                              link.click();
                                            }}
                                          >
                                            <Download className="w-4 h-4 mr-2" />
                                            Download File
                                          </Button>
                                          <Button 
                                            onClick={() => window.open(note.fileUrl, '_blank')}
                                            variant="outline"
                                          >
                                            <Eye className="w-4 h-4 mr-2" />
                                            Try to Open
                                          </Button>
                                        </div>
                                      </div>
                                    );
                                }
                              })()}
                              
                              {note.description && (
                                <div className="border-t pt-4">
                                  <h4 className="font-medium mb-2">Description</h4>
                                  <p className="text-muted-foreground">{note.description}</p>
                                </div>
                              )}
                            </div>
                          </DialogContent>
                        </Dialog>
                        <Button 
                          variant="default" 
                          size="sm" 
                          onClick={() => window.open(note.fileUrl, '_blank')}
                          data-testid={`button-download-note-${note.id}`}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Download
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2" data-testid="text-no-notes-title">
              No Handwritten Notes Found
            </h3>
            <p className="text-muted-foreground" data-testid="text-no-notes-description">
              {selectedSubject !== "all" || selectedClass !== "all"
                ? "Try adjusting your filters to see more notes." 
                : "Check back later for handwritten notes and study materials."}
            </p>
            {(selectedSubject !== "all" || selectedClass !== "all") && (
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => {
                  setSelectedSubject("all");
                  setSelectedClass("all");
                }}
                data-testid="button-clear-all-filters"
              >
                Clear All Filters
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}