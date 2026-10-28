/**
 * Tạo âm thanh "Ding" thanh nhẹ chuẩn hệ thống Windows
 * Sử dụng Web Audio API không cần tải file âm thanh ngoài
 */
let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (!sharedAudioCtx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        sharedAudioCtx = new AudioContextClass();
      }
    }
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function playWindowsModalDing() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Âm thanh hai tần số hòa âm nhẹ nhàng kiểu Windows Asterisk / Exclamation
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    // Bắt đầu ở 820Hz lướt nhẹ lên 1050Hz (tạo âm "tính" thanh tao)
    osc.frequency.setValueAtTime(820, now);
    osc.frequency.exponentialRampToValueAtTime(1050, now + 0.05);

    // Âm lượng vừa phải, êm tai (0.12) và tắt dần mượt mà
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.22);
  } catch {
    // Trình duyệt có thể hạn chế âm thanh nếu chưa có user gesture
  }
}
