/**
 * Web Audio API helper to synthesize beautiful, warm, and responsive musical tones
 * for dental clinical interactions.
 */

// A beautiful, bright, and harmonious Pentatonic scale in A Major / C# minor
// This yields an extremely pleasant, soothing, and high-tech "lullaby" chime
const PENTATONIC_SCALE = [
  311.13, // Eb4
  349.23, // F4
  392.00, // G4
  466.16, // Bb4
  523.25, // C5
  587.33, // D5
  622.25, // Eb5
  698.46, // F5
  783.99, // G5
  932.33, // Bb5
  1046.50, // C6
  1174.66, // D6
  1244.51, // Eb6
  1396.91, // F6
];

// Reusable singleton AudioContext to prevent exceeding the browser limit
let sharedAudioContext: AudioContext | null = null;
let isAudioUnlocked = false;

/**
 * Proactively unlocks Web Audio API, HTML5 Audio, and SpeechSynthesis
 * on mobile devices, PWAs, WebViews, and desktop browsers upon first user interaction.
 */
export function unlockGlobalAudio() {
  if (isAudioUnlocked) return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      if (!sharedAudioContext) {
        sharedAudioContext = new AudioContextClass();
      }
      if (sharedAudioContext.state === "suspended") {
        sharedAudioContext.resume().catch(() => {});
      }
    }

    // Play ultra-short silent audio to unlock HTML5 media element in mobile browser / Capacitor / WebView
    const silentAudio = new Audio("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA");
    silentAudio.volume = 0.01;
    const p = silentAudio.play();
    if (p !== undefined) {
      p.then(() => {
        silentAudio.pause();
        isAudioUnlocked = true;
      }).catch(() => {});
    }

    // Unpause SpeechSynthesis if suspended on mobile
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch (_) {}
    }
  } catch (e) {
    // Ignore unlock warning
  }
}

export function playToothClickSound(toothIdentifier?: string | number | null) {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    
    if (!sharedAudioContext) {
      sharedAudioContext = new AudioContextClass();
    }
    
    const ctx = sharedAudioContext;
    
    // Ensure the contextual audio is active (and not suspended by user-interaction policies)
    if (ctx.state === "suspended") {
      ctx.resume();
    }
    
    // Choose a frequency based on the tooth number to create a playful musical effect (Kalimba of teeth!)
    let baseFreq = 523.25; // Default C5
    if (toothIdentifier !== undefined && toothIdentifier !== null) {
      const toothStr = toothIdentifier.toString().replace(/\D/g, "");
      const toothNum = parseInt(toothStr, 10);
      if (!isNaN(toothNum)) {
        // Map tooth to a pitch in the pentatonic scale
        const index = toothNum % PENTATONIC_SCALE.length;
        baseFreq = PENTATONIC_SCALE[index];
      }
    }

    const now = ctx.currentTime;

    // 1. Warm core tone (Sine Wave)
    const oscCore = ctx.createOscillator();
    const gainCore = ctx.createGain();
    oscCore.type = "sine";
    oscCore.frequency.setValueAtTime(baseFreq, now);
    
    // Slight vibrato or movement
    oscCore.frequency.exponentialRampToValueAtTime(baseFreq * 0.99, now + 0.3);
    
    gainCore.gain.setValueAtTime(0.0, now);
    gainCore.gain.linearRampToValueAtTime(0.12, now + 0.015); // Fast attack
    gainCore.gain.exponentialRampToValueAtTime(0.001, now + 0.45); // Smooth decay

    // 2. High sparkle chime (Triangular Wave)
    const oscChime = ctx.createOscillator();
    const gainChime = ctx.createGain();
    oscChime.type = "sine";
    // Harmonic highlight: one octave up
    oscChime.frequency.setValueAtTime(baseFreq * 2.0, now);
    
    gainChime.gain.setValueAtTime(0.0, now);
    gainChime.gain.linearRampToValueAtTime(0.05, now + 0.005); // Faster attack
    gainChime.gain.exponentialRampToValueAtTime(0.001, now + 0.25); // Faster decay

    // 3. Low-pass filter for warmth and elegance (removing harsh clicks)
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(4000, now);
    filter.frequency.exponentialRampToValueAtTime(800, now + 0.4);

    // Connections
    oscCore.connect(gainCore);
    oscChime.connect(gainChime);

    gainCore.connect(filter);
    gainChime.connect(filter);

    filter.connect(ctx.destination);

    // Playback
    oscCore.start(now);
    oscChime.start(now);

    oscCore.stop(now + 0.5);
    oscChime.stop(now + 0.3);
  } catch (error) {
    console.warn("Failed to play tooth sound:", error);
  }
}

/**
 * Plays a beautifully crafted, warm, high-tech card spinning/rotation sound.
 * Synthesizes a fluttering pitch-sweep whoosh using AM simulation (tremolo/flutter)
 * and a sweeping resonant bandpass filter to evoke a solid tactile card turning in 3D.
 */
export function playCardFlipSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioContextClass();
    }

    const ctx = sharedAudioContext;
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const now = ctx.currentTime;
    const duration = 0.35; // clean, fast 350ms paper flick/slide

    // 1. Synthesize a tiny white noise buffer on the fly for the organic paper rustle/friction
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // White noise with tiny random variations
      data[i] = Math.random() * 2 - 1;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buffer;

    // 2. High-resonant bandpass filter to shape the noise into a "shhhk" sweep
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.Q.setValueAtTime(2.2, now); // Sweet resonance for paper friction
    // Sweep the filter down to simulate the paper slide releasing
    noiseFilter.frequency.setValueAtTime(1700, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(450, now + duration);

    // Envelope for the rustle gain
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0, now);
    noiseGain.gain.linearRampToValueAtTime(0.07, now + 0.05); // Quick sweep up
    noiseGain.gain.linearRampToValueAtTime(0.04, now + 0.15); // Slide sustain
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration); // Smooth release

    // 3. Low-frequency bend oscillator (Triangle) to simulate the physical "flap" of the card bending
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = "triangle";
    bodyOsc.frequency.setValueAtTime(190, now);
    bodyOsc.frequency.linearRampToValueAtTime(75, now + 0.28);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0, now);
    bodyGain.gain.linearRampToValueAtTime(0.035, now + 0.06);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    // Connections
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);

    // Playback
    noiseSource.start(now);
    bodyOsc.start(now);

    noiseSource.stop(now + duration + 0.05);
    bodyOsc.stop(now + duration + 0.05);
  } catch (error) {
    console.warn("Failed to play card flip sound:", error);
  }
}

/**
 * Plays a beautiful, high-tech, soft but clear and loud tick on hover of options.
 * Matches the power and presence of the circle hover sound.
 */
export function playOptionHoverSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioContextClass();
    }

    const ctx = sharedAudioContext;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = "sine";
    // Crisp ascending sweep
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(1550, now + 0.05);

    // Elevated volume for strong presence, matching the circles' hover volume
    gainNode.gain.setValueAtTime(0.0, now);
    gainNode.gain.linearRampToValueAtTime(0.16, now + 0.005);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.07);
  } catch (error) {
    // Ignore block
  }
}

/**
 * Plays a brilliant, snappy crystalline chime sound for option/sub-choice clicks.
 * Highly satisfying, clear, and loud with beautiful harmonic presence.
 */
export function playOptionClickSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioContextClass();
    }

    const ctx = sharedAudioContext;
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const now = ctx.currentTime;

    // A snappy double-tap chime: F#5 (739.99 Hz) followed closely by C#6 (1109.73 Hz)
    const notes = [739.99, 1109.73];
    
    notes.forEach((freq, idx) => {
      const timeOffset = idx * 0.05; // Tight cascading tap
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + timeOffset);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.05, now + timeOffset + 0.15);

      // Warm, punchy high-gain volume for great response
      gainNode.gain.setValueAtTime(0.0, now + timeOffset);
      gainNode.gain.linearRampToValueAtTime(0.20, now + timeOffset + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + timeOffset + 0.3);

      // Add a subtle sine wave harmonic an octave up for maximum sparkle
      const harmonicOsc = ctx.createOscillator();
      const harmonicGain = ctx.createGain();
      
      harmonicOsc.type = "sine";
      harmonicOsc.frequency.setValueAtTime(freq * 2, now + timeOffset);
      
      harmonicGain.gain.setValueAtTime(0.0, now + timeOffset);
      harmonicGain.gain.linearRampToValueAtTime(0.08, now + timeOffset + 0.005);
      harmonicGain.gain.exponentialRampToValueAtTime(0.001, now + timeOffset + 0.15);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      harmonicOsc.connect(harmonicGain);
      harmonicGain.connect(ctx.destination);

      osc.start(now + timeOffset);
      harmonicOsc.start(now + timeOffset);

      osc.stop(now + timeOffset + 0.35);
      harmonicOsc.stop(now + timeOffset + 0.2);
    });
  } catch (error) {
    // Ignore block
  }
}

/**
 * Plays an elegant, distinct, louder hover sound for the main treatment circles.
 * Features a bright high-pitch double-chime with high presence.
 */
export function playCircleHoverSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioContextClass();
    }

    const ctx = sharedAudioContext;
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const now = ctx.currentTime;
    
    // Two quick cascading crystalline frequencies
    const frequencies = [880, 1318.51]; // A5 and E6 (harmonic fifth)
    
    frequencies.forEach((freq, idx) => {
      const timeOffset = idx * 0.04;
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + timeOffset);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + timeOffset + 0.12);
      
      // Distinct, louder presence
      gainNode.gain.setValueAtTime(0.0, now + timeOffset);
      gainNode.gain.linearRampToValueAtTime(0.18, now + timeOffset + 0.01); 
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + timeOffset + 0.15);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc.start(now + timeOffset);
      osc.stop(now + timeOffset + 0.2);
    });
  } catch (error) {
    // Ignore block
  }
}

/**
 * Plays a rich, resonant, deep-tech three-note chord sound for circle clicks.
 * Considerably louder and distinct from option clicks.
 */
export function playCircleClickSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioContextClass();
    }

    const ctx = sharedAudioContext;
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const now = ctx.currentTime;
    
    // A beautiful major triad chord: D5 (587.33 Hz), F#5 (739.99 Hz), C#6 (1109.73 Hz)
    const chord = [587.33, 739.99, 1109.73]; // majestic major 7th feel
    
    chord.forEach((freq, idx) => {
      // Arpeggiate slightly for extra charm
      const timeOffset = idx * 0.035;
      
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      // Use triangle wave for a warm, synth-marimba like luxurious attack
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + timeOffset);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.98, now + timeOffset + 0.4);
      
      gainNode.gain.setValueAtTime(0.0, now + timeOffset);
      gainNode.gain.linearRampToValueAtTime(0.25, now + timeOffset + 0.015); // Powerful attack
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + timeOffset + 0.5); // Sweet decay
      
      // Add a tiny sine harmonic for crispness
      const harmonicOsc = ctx.createOscillator();
      const harmonicGain = ctx.createGain();
      harmonicOsc.type = "sine";
      harmonicOsc.frequency.setValueAtTime(freq * 2, now + timeOffset);
      
      harmonicGain.gain.setValueAtTime(0.0, now + timeOffset);
      harmonicGain.gain.linearRampToValueAtTime(0.08, now + timeOffset + 0.01);
      harmonicGain.gain.exponentialRampToValueAtTime(0.001, now + timeOffset + 0.25);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      harmonicOsc.connect(harmonicGain);
      harmonicGain.connect(ctx.destination);
      
      osc.start(now + timeOffset);
      harmonicOsc.start(now + timeOffset);
      
      osc.stop(now + timeOffset + 0.6);
      harmonicOsc.stop(now + timeOffset + 0.3);
    });
  } catch (error) {
    // Ignore block
  }
}

/**
 * Plays a loud, highly realistic, organic physical stamp/seal sound.
 * Combining a heavy woody thump, a metal/brass paper contact click,
 * and a high-grain paper friction noise.
 */
export function playStampSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioContextClass();
    }

    const ctx = sharedAudioContext;
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const now = ctx.currentTime;

    // 1. Heavy physical thump (desks/wood vibration) - quite loud
    const thumpOsc = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thumpOsc.type = "triangle";
    thumpOsc.frequency.setValueAtTime(140, now);
    thumpOsc.frequency.exponentialRampToValueAtTime(65, now + 0.18);

    thumpGain.gain.setValueAtTime(0.0, now);
    thumpGain.gain.linearRampToValueAtTime(0.75, now + 0.005); // High initial loud spike
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28); 

    // 2. High-frequency contact click (metal/brass latch meeting paper)
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = "sine";
    clickOsc.frequency.setValueAtTime(1600, now);
    clickOsc.frequency.exponentialRampToValueAtTime(400, now + 0.05);

    clickGain.gain.setValueAtTime(0.0, now);
    clickGain.gain.linearRampToValueAtTime(0.35, now + 0.003);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    // 3. Ink/Paper rubbing friction noise burst
    const duration = 0.20;
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
       data[i] = Math.random() * 2 - 1;
    }
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buffer;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.setValueAtTime(550, now);
    noiseFilter.frequency.exponentialRampToValueAtTime(220, now + duration);
    noiseFilter.Q.setValueAtTime(1.8, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0, now);
    noiseGain.gain.linearRampToValueAtTime(0.40, now + 0.006);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    // Connections
    thumpOsc.connect(thumpGain);
    thumpGain.connect(ctx.destination);

    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    // Playback
    thumpOsc.start(now);
    clickOsc.start(now);
    noiseSource.start(now);

    thumpOsc.stop(now + 0.35);
    clickOsc.stop(now + 0.08);
    noiseSource.stop(now + duration + 0.05);
  } catch (error) {
    console.warn("Failed to play stamp sound:", error);
  }
}

/**
 * Plays an epic earth-shattering, volcanic rumble combined with a crystal shatter sound effect.
 * Perfect for rich, immersive screen destruction transitions.
 */
export function playShatterOrEruptionSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioContextClass();
    }

    const ctx = sharedAudioContext;
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const now = ctx.currentTime;
    const duration = 1.8; // beautiful long explosion

    // 1. Deep Volcano rumble (low triangle wave sweeping down)
    const rumbleOsc = ctx.createOscillator();
    const rumbleGain = ctx.createGain();
    rumbleOsc.type = "sawtooth";
    rumbleOsc.frequency.setValueAtTime(100, now);
    rumbleOsc.frequency.linearRampToValueAtTime(30, now + duration);

    // Deep low pass on rumble
    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = "lowpass";
    rumbleFilter.frequency.setValueAtTime(180, now);
    rumbleFilter.frequency.exponentialRampToValueAtTime(40, now + duration);

    rumbleGain.gain.setValueAtTime(0, now);
    rumbleGain.gain.linearRampToValueAtTime(0.4, now + 0.1);
    rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    rumbleOsc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(ctx.destination);

    // 2. High-frequency glass shatter/crystallites (several short high-pitched sine sweeps)
    const glassNotes = [1800, 2200, 3100, 1400, 2500];
    glassNotes.forEach((freq, idx) => {
      const offset = idx * 0.08;
      const glassOsc = ctx.createOscillator();
      const glassGain = ctx.createGain();
      glassOsc.type = "sine";
      glassOsc.frequency.setValueAtTime(freq, now + offset);
      glassOsc.frequency.exponentialRampToValueAtTime(freq * 0.4, now + offset + 0.35);

      glassGain.gain.setValueAtTime(0, now + offset);
      glassGain.gain.linearRampToValueAtTime(0.12, now + offset + 0.01);
      glassGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.35);

      glassOsc.connect(glassGain);
      glassGain.connect(ctx.destination);

      glassOsc.start(now + offset);
      glassOsc.stop(now + offset + 0.4);
    });

    // 3. Noise crash (synthesize massive crash puff)
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const crashSource = ctx.createBufferSource();
    crashSource.buffer = buffer;

    const crashFilter = ctx.createBiquadFilter();
    crashFilter.type = "bandpass";
    crashFilter.frequency.setValueAtTime(350, now);
    crashFilter.frequency.exponentialRampToValueAtTime(80, now + duration);
    crashFilter.Q.setValueAtTime(2.0, now);

    const crashGain = ctx.createGain();
    crashGain.gain.setValueAtTime(0, now);
    crashGain.gain.linearRampToValueAtTime(0.35, now + 0.03);
    crashGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    crashSource.connect(crashFilter);
    crashFilter.connect(crashGain);
    crashGain.connect(ctx.destination);

    // Playback
    rumbleOsc.start(now);
    crashSource.start(now);

    rumbleOsc.stop(now + duration + 0.1);
    crashSource.stop(now + duration + 0.1);
  } catch (error) {
    console.warn("Failed to play shatter/eruption sound:", error);
  }
}

/**
 * Plays a clear, melodic, repeating-friendly dual-ring alarm chime
 * when a scheduled reminder reaches its date and time.
 */
export function playReminderAlarmSound() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!sharedAudioContext) {
      sharedAudioContext = new AudioContextClass();
    }

    const ctx = sharedAudioContext;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const bursts = [0, 0.42];
    const notes = [659.25, 880.0, 1108.73];

    bursts.forEach((burstOffset) => {
      notes.forEach((freq, idx) => {
        const startTime = now + burstOffset + idx * 0.085;
        const osc = ctx.createOscillator();
        const harmonic = ctx.createOscillator();
        const gainNode = ctx.createGain();
        const harmonicGain = ctx.createGain();

        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, startTime);

        harmonic.type = "sine";
        harmonic.frequency.setValueAtTime(freq * 2, startTime);

        gainNode.gain.setValueAtTime(0.0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.28, startTime + 0.015);
        gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 0.34);

        harmonicGain.gain.setValueAtTime(0.0, startTime);
        harmonicGain.gain.linearRampToValueAtTime(0.1, startTime + 0.01);
        harmonicGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.22);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        harmonic.connect(harmonicGain);
        harmonicGain.connect(ctx.destination);

        osc.start(startTime);
        harmonic.start(startTime);

        osc.stop(startTime + 0.36);
        harmonic.stop(startTime + 0.24);
      });
    });
  } catch (error) {
    console.warn("Failed to play reminder alarm sound:", error);
  }
}



