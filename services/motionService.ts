import { MotionData } from '../types';

// Simple motion detection by comparing pixel difference between frames
export class MotionDetector {
  private prevFrame: Uint8ClampedArray | null = null;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 64; // Low res for performance
  private height = 48;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })!;
  }

  process(video: HTMLVideoElement): MotionData {
    if (video.readyState !== 4) return { x: 0, y: 0, intensity: 0 };

    this.ctx.drawImage(video, 0, 0, this.width, this.height);
    const imageData = this.ctx.getImageData(0, 0, this.width, this.height);
    const data = imageData.data;
    
    let diffSum = 0;
    let xSum = 0;
    let ySum = 0;
    let pixelCount = 0;

    if (this.prevFrame) {
      for (let i = 0; i < data.length; i += 4) {
        // Simple luminance diff
        const r = Math.abs(data[i] - this.prevFrame[i]);
        const g = Math.abs(data[i + 1] - this.prevFrame[i + 1]);
        const b = Math.abs(data[i + 2] - this.prevFrame[i + 2]);
        const diff = (r + g + b) / 3;

        if (diff > 20) { // Threshold
          diffSum += diff;
          const pixelIdx = i / 4;
          const x = pixelIdx % this.width;
          const y = Math.floor(pixelIdx / this.width);
          
          xSum += x;
          ySum += y;
          pixelCount++;
        }
      }
    }

    // Save current frame for next loop
    this.prevFrame = new Uint8ClampedArray(data);

    if (pixelCount > 0) {
      const avgX = (xSum / pixelCount) / this.width; // 0 to 1
      const avgY = (ySum / pixelCount) / this.height; // 0 to 1
      
      // Normalize to -1 to 1, invert X because webcam is mirrored usually
      return {
        x: (avgX - 0.5) * 2 * -1, 
        y: (avgY - 0.5) * 2,
        intensity: Math.min(diffSum / (this.width * this.height * 20), 1)
      };
    }

    return { x: 0, y: 0, intensity: 0 };
  }
}
