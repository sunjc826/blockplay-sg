import { describe, expect, it } from 'vitest';
import { browserName, builtInOnWindows, cardName, gpuNoticeFor } from './gpu-notice';

const UHD = 'ANGLE (Intel, Intel(R) UHD Graphics (0x0000A788) Direct3D11 vs_5_0 ps_5_0, D3D11-32.0.101.6881)';
const EDGE = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0';

describe('the built-in graphics notice', () => {
  it('speaks up for a processor\'s own graphics on Windows', () => {
    expect(builtInOnWindows(UHD)).toBe(true);
    expect(builtInOnWindows('ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x000046A6) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(true);
    expect(builtInOnWindows('ANGLE (Intel, Intel(R) Arc(TM) Graphics (0x00007D55) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(true);
    expect(builtInOnWindows('ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001638) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(true);
    expect(builtInOnWindows('ANGLE (AMD, AMD Radeon(TM) 780M Graphics (0x000015BF) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(true);
  });
  it('stays quiet for a real card, another system, or a software renderer', () => {
    expect(builtInOnWindows('ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Laptop GPU (0x000028E0) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(false);
    expect(builtInOnWindows('ANGLE (AMD, AMD Radeon RX 7600 (0x00007480) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(false);
    expect(builtInOnWindows('ANGLE (Intel, Intel(R) Arc(TM) A770 Graphics (0x000056A0) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(false);
    expect(builtInOnWindows('ANGLE (Intel Inc., Intel(R) Iris(TM) Plus Graphics OpenGL Engine, OpenGL 4.1)')).toBe(false);
    expect(builtInOnWindows('ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)')).toBe(false);
    expect(builtInOnWindows('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)')).toBe(false);
    expect(builtInOnWindows('ANGLE (Microsoft, Microsoft Basic Render Driver (0x0000008C) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(false);
    expect(builtInOnWindows('')).toBe(false);
  });
  it('names the card and the browser plainly', () => {
    expect(cardName(UHD)).toBe('Intel UHD Graphics');
    expect(browserName(EDGE)).toBe('Microsoft Edge');
    expect(browserName(EDGE.replace(/ Edg\/.*/, ''))).toBe('Google Chrome');
    expect(gpuNoticeFor(UHD, EDGE)).toEqual({ card: 'Intel UHD Graphics', browser: 'Microsoft Edge' });
    expect(gpuNoticeFor('ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', EDGE)).toBeNull();
  });
});
