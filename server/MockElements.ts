// Collection of mocking virtual elements

import { EventBusClass } from './EventBus.js';
import Logger from './Logger.js';
import { RegistryClass } from './Registry.js';
import { VirtualBaseElement } from './VirtualBaseElement.js';

export class MockSwitch extends VirtualBaseElement {
  async doAction(action: { [key: string]: any }) {
    const v = this.state.value;
    if (action.value != null) { this.state.value = action.value; }
    if (action.toggle != null) { this.state.value = (this.state.value ? 0 : 1); }
    super.doAction(action);
    if (v !== this.state.value) {
      this.eventBus.queueEvents(this.config.onvalue, String(this.state.value));
    }
  }
} // MockSwitch


export class MockReference extends VirtualBaseElement {
  private _lastState = { reference: undefined, invalue: undefined, value: 0 };

  async doAction(action: { [key: string]: any }) {
    if (action.value != null) { this.state.invalue = Number(action.value); }
    if (action.reference != null) { this.state.reference = Number(action.reference); }
    super.doAction(action);
    this.state.value = (this.state.invalue > this.state.reference) ? 1 : 0;
    if (this.config.inverse) {
      this.state.value = 1 - this.state.value;
    }
  }

  loop() {
    if (this.state.value !== this._lastState.value) {
      this.eventBus.queueEvents(this.config.onvalue, String(this.state.value));
      this._lastState.value = this.state.value;
    }
  }
} // MockReference


export class MockDHT extends VirtualBaseElement {
  private _nextRead = Date.now() + 1 * 1000;
  private _defaultConfig = { readtime: 60 };
  private _lastState = { temperature: undefined, humidity: undefined };

  setConfig(bus: EventBusClass, config: { [key: string]: any }) {
    super.setConfig(bus, config, this._defaultConfig);
    // this.state = Object.assign(this.state, {
    //   temperature: this.config.temperature,
    //   humidity: this.config.humidity
    // });
  }

  // async doAction(action: any) {
  //   if (action.temperature) { this.state.temperature = action.temperature; }
  //   if (action.humidity) { this.state.humidity = action.humidity; }
  //   super.doAction(action);
  // }

  loop() {
    const now = Date.now();
    super.loop();

    if (now > this._nextRead) {
      this.state.temperature = String(16 + Math.floor(Math.random() * 12)) + '.00';
      this.state.humidity = String(40 + Math.floor(Math.random() * 20)) + '.00';
      this._nextRead = now + 10 * 1000;
    }

    if (this.state.temperature !== this._lastState.temperature) {
      this.eventBus.queueEvents(this.config.ontemperature, this.state.temperature);
      this._lastState.temperature = this.state.temperature;
    }

    if (this.state.humidity !== this._lastState.humidity) {
      this.eventBus.queueEvents(this.config.onhumidity, this.state.humidity);
      this._lastState.humidity = this.state.humidity;
    }

  }

} // MockReference


export class MockDallas extends VirtualBaseElement {
  private _nextRead = Date.now();
  private _lastTemperature: string | undefined;
  private _defaultConfig = { temperature: '21.50', readtime: 60 };

  setConfig(bus: EventBusClass, config: { [key: string]: any }) {
    super.setConfig(bus, config, this._defaultConfig);
    this.state.temperature = String(this.config.temperature);
  }

  loop() {
    const now = Date.now();
    super.loop();

    if (now > this._nextRead) {
      const readTime = Number(String(this.config.readtime).replace(/s$/, '')) || 60;
      this.state.temperature = String(this.config.temperature);
      this._nextRead = now + readTime * 1000;
    }

    if (this.state.temperature !== this._lastTemperature) {
      this.eventBus.queueEvents(this.config.ontemperature, this.state.temperature);
      this._lastTemperature = this.state.temperature;
    }
  }
} // MockDallas


export class MockValue extends VirtualBaseElement {
  private _defaultConfig = { step: 1, value: 0 };

  setConfig(bus: EventBusClass, config: { [key: string]: any }) {
    super.setConfig(bus, config, this._defaultConfig);
    this.state = Object.assign(this.state, {
      value: this.config.value
    });
  }

  async doAction(action: { [key: string]: any }) {
    const step = this.config.step;
    const v = this.state.value;
    if (action.value != null) { this.state.value = action.value; }
    if (action.up != null) { this.state.value = Number(v) + Number(action.up) * step; }
    if (action.down != null) { this.state.value = Number(v) - Number(action.down) * step; }
    super.doAction(action);

    if (v !== this.state.value) {
      this.eventBus.queueEvents(this.config.onvalue, this.state.value);
    }
  }
} // MockValue


export class MockDevice extends VirtualBaseElement {
  private boardStart = new Date().valueOf();

  async getState(): Promise<unknown> {
    const now = new Date().valueOf();
    this.state.nextboot = 30000 - Math.floor((now - this.boardStart) / 1000);
    return (this.state);
  }

  async doAction(action: { [key: string]: any }) {
    if (action.log !== null) { Logger.info('>>', action.log); }
    super.doAction(action);
  }
} // MockDevice


export class MockTime extends VirtualBaseElement {
  async getState(): Promise<{ [key: string]: any }> {
    const now = new Date().toISOString();
    this.state.now =
      this.state.value = now.substring(0, 19).replace(/T/, ' ');
    return (this.state);
  }
} // MockTime

export class MockBL0937 extends VirtualBaseElement {
  private _defaultConfig = { step: 1, value: 0 };

  setConfig(bus: EventBusClass, config: { [key: string]: any }) {
    super.setConfig(bus, config, this._defaultConfig);
    this.state.mode = String(this.config.mode ?? 'voltage');
  }

  async getState(): Promise<unknown> {
    const p = 100 + Math.floor(Math.random() * 21); // power between 100 and 120
    const v = 228 + Math.floor(Math.random() * 5); // voltage is between 228 and 232

    this.state.power = p;
    if (this.state.mode === 'current') {
      delete this.state.voltage;
      this.state.current = Math.floor(p * 1000 / v);
    } else if (this.state.mode === 'voltage') {
      delete this.state.current;
      this.state.voltage = v;
    }
    return (this.state);
  }

  async doAction(action: { [key: string]: any }) {
    if ((action.mode === 'current') || (action.mode === 'voltage')) {
      this.state.mode = action.mode;
    }
    super.doAction(action);
  }
}


// support changing the state by action - some properties
export class MockStandard extends VirtualBaseElement {

  constructor(typeName: string, id: string) {
    super(typeName, id);
  }

  setConfig(bus: EventBusClass, config: { [key: string]: any }) {
    super.setConfig(bus, config);
    this.state.value = config.value || 0;
  }

  async doAction(action: { [key: string]: any }) {
    super.doAction(action);
    if (action.value != null) { this.state.value = action.value; }
    if (action.mode != null) { this.state.mode = action.mode; }
    if (action.brightness != null) { this.state.brightness = action.brightness; }
  }
} // class MockStandard

export class MockRFCodes extends MockStandard {
  setConfig(bus: EventBusClass, config: { [key: string]: any }) {
    super.setConfig(bus, config);
    this.state.received = config.received ?? '';
  }
} // class MockRFCodes

// support changing the state by action - some properties
export class MockTimer extends VirtualBaseElement {
  restart = false;
  startTime = Date.now();
  waitTime = 20;
  pulseTime = 20;
  cycleTime = 60;

  setConfig(bus: EventBusClass, config: { [key: string]: any }) {
    super.setConfig(bus, config);
    this.restart = Boolean(config.restart);
    this.waitTime = this.durationToSeconds(config.waittime ?? 20);
    this.pulseTime = this.durationToSeconds(config.pulsetime ?? 20);
    this.cycleTime = this.durationToSeconds(config.cycletime ?? 60);
    this.cycleTime = Math.max(this.cycleTime, this.waitTime + this.pulseTime);
    this.state.value = config.value || 0;
    this.state.mode = config.mode || 'timer';
  }

  durationToSeconds(value: unknown): number {
    const text = String(value).trim().toLowerCase();
    if (text.endsWith('h')) return parseInt(text, 10) * 3600;
    if (text.endsWith('m')) return parseInt(text, 10) * 60;
    if (text.endsWith('s')) return parseInt(text, 10);
    if (text.includes(':')) {
      const parts = text.split(':').map(part => Number(part));
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      if (parts.length === 2) return parts[0] * 60 + parts[1];
    }
    return Number(text) || 0;
  }

  async doAction(action: { [key: string]: any }) {
    super.doAction(action);
    if (action.mode != null) { this.state.mode = action.mode; }
    if (action.start != null) {
      this.state.mode = 'timer';
      this.startTime = Date.now();
    }
  }

  async getState(): Promise<{ [key: string]: any }> {
    if (this.state.mode === 'on') {
      this.state.value = 1;
    } else if (this.state.mode === 'off') {
      this.state.value = 0;
    } else {
      const d = (Date.now() - this.startTime) / 1000;
      this.state.time = d;
      if (d < this.waitTime) {
        this.state.value = 0;
      } else if (d < this.waitTime + this.pulseTime) {
        this.state.value = 1;
      } else {
        this.state.value = 0;
        if ((d > this.cycleTime) && (this.restart)) {
          this.startTime = Date.now();
        }
      }
    }
    return (this.state);
  }
} // class MockTimer


export class MockDisplay extends VirtualBaseElement {
  constructor(typeName: string, id: string) {
    super(typeName.toLowerCase(), id);
  }

  setConfig(bus: EventBusClass, config: { [key: string]: any }) {
    super.setConfig(bus, config);
    this.state.page = Number(config.page ?? 1);
  }

  async doAction(action: { [key: string]: any }) {
    if (action.page != null) {
      this.state.page = Number(action.page);
    }
    if (action.addpage != null) {
      const next = Number(this.state.page || 1) + Number(action.addpage);
      this.state.page = next > 0 ? next : 1;
    }
    super.doAction(action);
  }
} // class MockDisplay


export class MockTM1637 extends VirtualBaseElement {
  setConfig(bus: EventBusClass, config: { [key: string]: any }) {
    super.setConfig(bus, config);
    this.state.value = String(config.value ?? '--:--');
    this.state.brightness = String(config.brightness ?? 4);
  }

  async doAction(action: { [key: string]: any }) {
    if (action.value != null) this.state.value = String(action.value);
    if (action.brightness != null) this.state.brightness = String(action.brightness);
    super.doAction(action);
  }
} // MockTM1637


export class MockRadio extends VirtualBaseElement {
  setConfig(bus: EventBusClass, config: { [key: string]: any }) {
    super.setConfig(bus, config);
    this.state.frequency = String(config.frequency ?? 8930);
    this.state.volume = String(config.volume ?? 0);
    this.state.stationname = String(config.stationname ?? '');
    this.state.rssi = String(config.rssi ?? 63);
    this.state.snr = String(config.snr ?? 0);
  }

  async doAction(action: { [key: string]: any }) {
    if (action.frequency != null) this.state.frequency = String(action.frequency);
    if (action.volume != null) this.state.volume = String(action.volume);
    if (action.seek != null) {
      const step = Number(action.seek) === 1 ? 10 : -10;
      this.state.frequency = String(Number(this.state.frequency) + step);
    }
    super.doAction(action);
  }
} // MockRadio


export function register(registry: RegistryClass) {
  registry.registerType('device', MockDevice);
  registry.registerType('dstime', MockTime);
  registry.registerType('ntptime', MockTime);
  registry.registerType('reference', MockReference);
  registry.registerType('dht', MockDHT);
  registry.registerType('dallas', MockDallas);

  registry.registerType('switch', MockSwitch);
  registry.registerType('button', MockStandard);
  registry.registerType('value', MockValue);
  registry.registerType('timer', MockTimer);
  registry.registerType('tm1637', MockTM1637);
  registry.registerType('radio', MockRadio);
  registry.registerType('displaylcd', MockDisplay);

  registry.registerType('digitalout', MockStandard);
  registry.registerType('pwmout', MockStandard);
  registry.registerType('neo', MockStandard);
  registry.registerType('color', MockStandard);
  registry.registerType('my9291', MockStandard);
  registry.registerType('p9813', MockStandard);
  registry.registerType('scene', MockStandard);
  registry.registerType('select', MockStandard);
  registry.registerType('rfsend', MockStandard);
  registry.registerType('rfcodes', MockRFCodes);

  registry.registerType('bl0937', MockBL0937);

  for (const type of [
    'display',
    'displayssd1306',
    'displaysh1106',
    'displayst7735',
    'displayst7789',
    'displayst7796',
    'displaygc9a01',
    'displayesp32panel',
  ]) {
    registry.registerType(type, MockDisplay);
  }

  registry.registerType('DisplaySSD1306', MockDisplay);
  registry.registerType('DisplaySH1106', MockDisplay);
  registry.registerType('DisplayST7735', MockDisplay);
  registry.registerType('DisplayST7789', MockDisplay);
  registry.registerType('DisplayST7796', MockDisplay);
  registry.registerType('DisplayGC9A01', MockDisplay);
  registry.registerType('DisplayESP32Panel', MockDisplay);
}

