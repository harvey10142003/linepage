import React, { useRef, useState, useEffect, MouseEvent } from 'react';
import { RichMenuArea, Coordinates, Bounds } from '../types';

interface VisualEditorProps {
  imageUrl: string | null;
  areas: RichMenuArea[];
  selectedAreaId: string | null;
  onAreaAdd: (bounds: Bounds) => void;
  onAreaSelect: (id: string) => void;
  onImageLoaded: (width: number, height: number) => void;
}

const VisualEditor: React.FC<VisualEditorProps> = ({
  imageUrl,
  areas,
  selectedAreaId,
  onAreaAdd,
  onAreaSelect,
  onImageLoaded
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startCoords, setStartCoords] = useState<Coordinates | null>(null);
  const [currentDragBounds, setCurrentDragBounds] = useState<Bounds | null>(null);

  // When image loads, communicate natural dimensions up
  const handleImageLoad = () => {
    if (imageRef.current) {
      onImageLoaded(imageRef.current.naturalWidth, imageRef.current.naturalHeight);
    }
  };

  const getRelativeCoords = (e: MouseEvent): Coordinates => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const handleMouseDown = (e: MouseEvent) => {
    if (!imageUrl || (e.target as HTMLElement).classList.contains('existing-area')) return;
    
    setIsDrawing(true);
    const coords = getRelativeCoords(e);
    setStartCoords(coords);
    setCurrentDragBounds({ x: coords.x, y: coords.y, width: 0, height: 0 });
    // Deselect if clicking on empty space
    onAreaSelect(''); 
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDrawing || !startCoords) return;

    const current = getRelativeCoords(e);
    const width = Math.abs(current.x - startCoords.x);
    const height = Math.abs(current.y - startCoords.y);
    const x = Math.min(current.x, startCoords.x);
    const y = Math.min(current.y, startCoords.y);

    setCurrentDragBounds({ x, y, width, height });
  };

  const handleMouseUp = () => {
    if (isDrawing && currentDragBounds && imageRef.current) {
      // Minimum size threshold to prevent accidental tiny clicks
      if (currentDragBounds.width > 10 && currentDragBounds.height > 10) {
        // Convert DOM coordinates to Image Natural coordinates
        const scaleX = imageRef.current.naturalWidth / imageRef.current.clientWidth;
        const scaleY = imageRef.current.naturalHeight / imageRef.current.clientHeight;

        const naturalBounds: Bounds = {
          x: Math.round(currentDragBounds.x * scaleX),
          y: Math.round(currentDragBounds.y * scaleY),
          width: Math.round(currentDragBounds.width * scaleX),
          height: Math.round(currentDragBounds.height * scaleY)
        };

        onAreaAdd(naturalBounds);
      }
    }
    setIsDrawing(false);
    setStartCoords(null);
    setCurrentDragBounds(null);
  };

  // Helper to scale natural bounds back to DOM bounds for rendering
  const getRenderStyle = (naturalBounds: Bounds) => {
    if (!imageRef.current) return {};
    const scaleX = imageRef.current.clientWidth / imageRef.current.naturalWidth;
    const scaleY = imageRef.current.clientHeight / imageRef.current.naturalHeight;

    return {
      left: `${naturalBounds.x * scaleX}px`,
      top: `${naturalBounds.y * scaleY}px`,
      width: `${naturalBounds.width * scaleX}px`,
      height: `${naturalBounds.height * scaleY}px`
    };
  };

  // Force re-render when window resizes to recalculate overlay positions
  const [_, setTick] = useState(0);
  useEffect(() => {
    const handleResize = () => setTick(t => t + 1);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div 
      ref={containerRef}
      className="relative select-none cursor-crosshair overflow-hidden rounded-lg border-2 border-dashed border-slate-300 bg-slate-100"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{ minHeight: '200px' }}
    >
      {imageUrl ? (
        <img 
          ref={imageRef}
          src={imageUrl} 
          alt="Rich Menu Base" 
          className="w-full h-auto block pointer-events-none"
          onLoad={handleImageLoad}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className="text-sm">請上傳圖片以開始編輯</span>
        </div>
      )}

      {/* Existing Areas */}
      {imageUrl && areas.map((area, index) => (
        <div
          key={area.id}
          className={`existing-area absolute border-2 flex items-center justify-center text-xs font-bold text-white transition-colors cursor-pointer
            ${area.id === selectedAreaId 
              ? 'bg-blue-500/40 border-blue-600 z-20' 
              : 'bg-green-500/20 border-green-500/50 hover:bg-green-500/30 z-10'
            }`}
          style={getRenderStyle(area.bounds)}
          onMouseDown={(e) => {
            e.stopPropagation(); // Prevent drawing start
            onAreaSelect(area.id);
          }}
        >
          <span className="bg-black/50 px-1.5 py-0.5 rounded backdrop-blur-sm pointer-events-none">
            {index + 1}
          </span>
        </div>
      ))}

      {/* Currently Drawing Area */}
      {isDrawing && currentDragBounds && (
        <div
          className="absolute border-2 border-blue-500 bg-blue-500/20 z-30 pointer-events-none"
          style={{
            left: currentDragBounds.x,
            top: currentDragBounds.y,
            width: currentDragBounds.width,
            height: currentDragBounds.height,
          }}
        />
      )}
    </div>
  );
};

export default VisualEditor;