// Microphone capture for Practice voice (P4.S1): passes each block of samples to the page, which
// keeps them in memory only for the cast and never stores or sends them.
class Capture extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor('magus-capture', Capture);
