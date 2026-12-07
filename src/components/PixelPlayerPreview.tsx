import React, { useEffect, useRef } from 'react';
import { TeamKit } from '../types/game';

export type PlayerFacing = 'front' | 'back' | 'hoop_right' | 'hoop_left';

export function drawPixelPlayer(
  ctx: CanvasRenderingContext2D,
  kit: TeamKit,
  options: {
    x: number;
    y: number;
    scale: number;
    pose: 'idle' | 'crouch' | 'release' | 'celebrate';
    facing?: PlayerFacing;
    hasBall?: boolean;
    frameTick?: number;
  }
): void {
  const { x, y, scale, pose, facing = 'front', hasBall = false, frameTick = 0 } = options;
  const p = scale; // 1 pixel unit in sprite space

  // Sprite is 16w x 28h anchored at bottom-center (x, y)
  const ox = Math.round(x - 8 * p);
  const oy = Math.round(y - 28 * p);

  const bounceOffset = pose === 'idle' ? (Math.floor(frameTick / 20) % 2 === 0 ? 0 : 1) : 0;
  const jumpOffset =
    pose === 'release'
      ? -3
      : pose === 'celebrate'
      ? -Math.abs(Math.sin(frameTick * 0.2)) * 4
      : 0;
  const crouchOffset = pose === 'crouch' ? 2 : 0;
  const dy = Math.round((bounceOffset + jumpOffset + crouchOffset) * p);

  const px = (gx: number, gy: number, gw: number, gh: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(
      Math.round(ox + gx * p),
      Math.round(oy + gy * p + dy),
      Math.ceil(gw * p),
      Math.ceil(gh * p)
    );
  };

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(Math.round(ox + 2 * p), Math.round(y - 1 * p), Math.round(12 * p), Math.round(2 * p));

  if (facing === 'hoop_right' || facing === 'hoop_left') {
    const dir = facing === 'hoop_right' ? 1 : -1;
    // Helper that flips horizontal coordinates cleanly around center x=8
    const spx = (gx: number, gy: number, gw: number, gh: number, color: string) => {
      const fx = dir === 1 ? gx : 16 - gx - gw;
      px(fx, gy, gw, gh, color);
    };

    // Sneakers angled toward hoop
    spx(4, 25 - crouchOffset * 0.3, 5, 3, '#f8fafc');
    spx(8, 25 - crouchOffset * 0.3, 5, 3, '#f8fafc');
    spx(4, 27 - crouchOffset * 0.3, 5, 1, kit.jerseyColor);
    spx(8, 27 - crouchOffset * 0.3, 5, 1, kit.jerseyColor);

    // Legs & Socks
    spx(5, 21, 3, 4, kit.skinTone);
    spx(8, 21, 3, 4, kit.skinTone);
    spx(5, 23, 3, 2, '#e2e8f0');
    spx(8, 23, 3, 2, '#e2e8f0');

    // Shorts (angled side-back profile)
    spx(4, 15, 8, 6, kit.shortsColor);
    if (kit.shortsPattern === 'side_stripe') {
      spx(7, 15, 2, 6, kit.shortsAccent);
    } else if (kit.shortsPattern === 'hem_trim') {
      spx(4, 20, 8, 1, kit.shortsAccent);
    } else if (kit.shortsPattern === 'bolt_trim') {
      spx(6, 16, 2, 2, kit.shortsAccent);
      spx(7, 18, 2, 2, kit.shortsAccent);
    } else if (kit.shortsPattern === 'double_band') {
      spx(4, 15, 8, 1, kit.shortsAccent);
      spx(4, 19, 8, 1, kit.shortsAccent);
    }

    // Jersey Torso
    spx(4, 7, 8, 8, kit.jerseyColor);
    spx(6, 7, 4, 1, kit.jerseyAccent);
    if (kit.jerseyPattern === 'vertical_stripes') {
      spx(5, 7, 1, 8, kit.jerseyAccent);
      spx(9, 7, 1, 8, kit.jerseyAccent);
    } else if (kit.jerseyPattern === 'chest_band') {
      spx(4, 10, 8, 3, kit.jerseyAccent);
    } else if (kit.jerseyPattern === 'side_panels') {
      spx(6, 7, 3, 8, kit.jerseyAccent);
    } else if (kit.jerseyPattern === 'diagonal_sash') {
      for (let i = 0; i < 5; i++) spx(4 + i, 8 + i, 2, 2, kit.jerseyAccent);
    } else if (kit.jerseyPattern === 'checker') {
      for (let cx = 4; cx < 12; cx += 2) {
        for (let cy = 8; cy < 15; cy += 2) {
          if ((cx + cy) % 4 === 0) spx(cx, cy, 1, 1, kit.jerseyAccent);
        }
      }
    }

    // Back/Side-Back Head looking toward hoop
    spx(5, 1, 6, 6, kit.skinTone);
    spx(4, 0, 5, 5, '#18181b'); // hair on back/top of head
    spx(4, 2, 7, 1, kit.headbandColor); // headband
    // Subtle eye profile toward hoop
    spx(9, 4, 1, 1, '#090b12');

    // Shooting Arm & Ball pointing toward hoop!
    if (pose === 'release') {
      spx(9, 0, 2, 8, kit.skinTone);
      spx(11, -1, 2, 3, kit.skinTone); // follow-through hand toward hoop
    } else if (pose === 'crouch') {
      spx(9, 4, 3, 5, kit.skinTone);
      if (hasBall) {
        spx(10, 1, 4, 4, '#ea580c');
        spx(11, 1, 2, 1, '#fb923c');
        spx(10, 3, 4, 1, '#7c2d12');
      }
    } else {
      spx(9, 7, 3, 5, kit.skinTone);
      if (hasBall) {
        spx(10, 10, 4, 4, '#ea580c');
        spx(11, 10, 2, 1, '#fb923c');
        spx(10, 12, 4, 1, '#7c2d12');
      }
    }
    return;
  }

  // Shared legs & sneakers for 'front' and 'back'
  px(3, 25 - crouchOffset * 0.3, 4, 3, '#f8fafc');
  px(9, 25 - crouchOffset * 0.3, 4, 3, '#f8fafc');
  px(3, 27 - crouchOffset * 0.3, 4, 1, kit.jerseyColor);
  px(9, 27 - crouchOffset * 0.3, 4, 1, kit.jerseyColor);

  px(4, 21, 3, 4, kit.skinTone);
  px(9, 21, 3, 4, kit.skinTone);
  px(4, 23, 3, 2, '#e2e8f0');
  px(9, 23, 3, 2, '#e2e8f0');

  // Shorts base
  px(3, 15, 10, 6, kit.shortsColor);
  px(7, 19, 2, 2, '#090b12');

  if (kit.shortsPattern === 'side_stripe') {
    px(3, 15, 2, 6, kit.shortsAccent);
    px(11, 15, 2, 6, kit.shortsAccent);
  } else if (kit.shortsPattern === 'hem_trim') {
    px(3, 20, 4, 1, kit.shortsAccent);
    px(9, 20, 4, 1, kit.shortsAccent);
  } else if (kit.shortsPattern === 'bolt_trim') {
    px(3, 16, 1, 2, kit.shortsAccent);
    px(4, 17, 1, 2, kit.shortsAccent);
    px(12, 16, 1, 2, kit.shortsAccent);
    px(11, 17, 1, 2, kit.shortsAccent);
  } else if (kit.shortsPattern === 'double_band') {
    px(3, 15, 10, 1, kit.shortsAccent);
    px(3, 19, 4, 1, kit.shortsAccent);
    px(9, 19, 4, 1, kit.shortsAccent);
  }

  // Torso / Jersey base
  px(3, 7, 10, 8, kit.jerseyColor);
  px(6, 7, 4, 1, kit.jerseyAccent);

  if (kit.jerseyPattern === 'vertical_stripes') {
    px(4, 7, 1, 8, kit.jerseyAccent);
    px(7, 8, 2, 7, kit.jerseyAccent);
    px(11, 7, 1, 8, kit.jerseyAccent);
  } else if (kit.jerseyPattern === 'chest_band') {
    px(3, 10, 10, 3, kit.jerseyAccent);
  } else if (kit.jerseyPattern === 'side_panels') {
    px(3, 7, 2, 8, kit.jerseyAccent);
    px(11, 7, 2, 8, kit.jerseyAccent);
  } else if (kit.jerseyPattern === 'diagonal_sash') {
    for (let i = 0; i < 6; i++) {
      px(3 + i, 8 + i, 2, 2, kit.jerseyAccent);
    }
  } else if (kit.jerseyPattern === 'checker') {
    for (let cx = 3; cx < 13; cx += 2) {
      for (let cy = 8; cy < 15; cy += 2) {
        if ((cx + cy) % 4 === 0) {
          px(cx, cy, 1, 1, kit.jerseyAccent);
        }
      }
    }
  }

  // Jersey Number Pixel Hint
  px(7, 11, 2, 2, kit.jerseyPattern === 'chest_band' ? kit.jerseyColor : kit.jerseyAccent);

  if (facing === 'back') {
    // Back view facing the hoop away from camera!
    // Ball held above/in front of head toward the hoop
    if (hasBall && (pose === 'crouch' || pose === 'idle')) {
      px(6, -1, 4, 4, '#ea580c');
      px(7, -1, 2, 1, '#fb923c');
      px(6, 1, 4, 1, '#7c2d12');
    }

    // Arms reaching up toward the hoop
    if (pose === 'release') {
      px(2, 0, 2, 7, kit.skinTone);
      px(12, 0, 2, 7, kit.skinTone);
    } else if (pose === 'crouch') {
      px(2, 3, 2, 5, kit.skinTone);
      px(12, 3, 2, 5, kit.skinTone);
    } else {
      px(1, 7, 2, 6, kit.skinTone);
      px(13, 7, 2, 6, kit.skinTone);
    }

    // Back of head (nape skin + full back hair + headband wrap, NO face/eyes)
    px(5, 5, 6, 2, kit.skinTone);
    px(5, 0, 6, 5, '#18181b');
    px(5, 2, 6, 1, kit.headbandColor);
  } else {
    // Front view facing the camera!
    if (pose === 'release' || pose === 'celebrate') {
      px(2, 2, 2, 6, kit.skinTone);
      px(12, 2, 2, 6, kit.skinTone);
    } else if (pose === 'crouch') {
      px(2, 6, 2, 4, kit.skinTone);
      px(12, 6, 2, 4, kit.skinTone);
    } else {
      px(1, 8, 2, 6, kit.skinTone);
      px(13, 8, 2, 6, kit.skinTone);
    }

    // Front of head with face & eyes
    px(5, 1, 6, 6, kit.skinTone);
    px(5, 0, 6, 2, '#18181b');
    px(5, 2, 6, 1, kit.headbandColor);
    px(6, 4, 1, 1, '#090b12');
    px(9, 4, 1, 1, '#090b12');

    if (hasBall && (pose === 'idle' || pose === 'crouch')) {
      const bx = pose === 'crouch' ? 6 : 12;
      const by = pose === 'crouch' ? 3 : 11;
      px(bx, by, 4, 4, '#ea580c');
      px(bx + 1, by, 2, 1, '#fb923c');
      px(bx, by + 2, 4, 1, '#7c2d12');
    }
  }
}

interface PixelPlayerPreviewProps {
  kit: TeamKit;
  pose?: 'idle' | 'crouch' | 'release' | 'celebrate';
  size?: number;
}

export const PixelPlayerPreview: React.FC<PixelPlayerPreviewProps> = ({
  kit,
  pose = 'idle',
  size = 160,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let animId = 0;
    let tick = 0;

    const render = () => {
      tick++;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Subtle pixel spotlight pedestal
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(10, 74, 60, 10);
          ctx.fillStyle = '#334155';
          ctx.fillRect(14, 72, 52, 4);

          drawPixelPlayer(ctx, kit, {
            x: 40,
            y: 76,
            scale: 2.3,
            pose,
            facing: 'front',
            hasBall: pose !== 'celebrate',
            frameTick: tick,
          });
        }
      }
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [kit, pose]);

  return (
    <canvas
      ref={canvasRef}
      width={80}
      height={88}
      style={{ width: size, height: Math.round(size * 1.1) }}
      className="pixelated mx-auto block"
    />
  );
};
