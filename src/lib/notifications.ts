import { EventEmitter } from "events";

const emitter = new EventEmitter();

export function on(event: string | symbol, listener: (...args: any[]) => void) {
  emitter.on(event, listener);
}

export function emit(event: string | symbol, payload?: any) {
  emitter.emit(event, payload);
}

export default emitter;
