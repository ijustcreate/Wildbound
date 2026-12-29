const { WebSocketServer, WebSocket } = require("ws");
const { randomBytes } = require("crypto");
const os = require("os");
const {LanRoom}=require("./lan/room.cjs");
class RoomTransport {
  constructor(emit) {
    this.emit = emit;
    this.peers = new Map();
    this.next = 1;
    this.lan=new LanRoom(emit);
  }
  stop() {
    this.lan.stop();
    this.client?.close();
    this.client = null;
    for (const s of this.peers.values()) s.close();
    this.peers.clear();
    this.server?.close();
    this.server = null;
  }
  interfaces(){return this.lan.interfaces();}
  async host(address) {
    this.stop();
    return this.lan.host(address);
  }
  async join(address, name) {
    this.stop();
    if (!/^[a-zA-Z0-9.\-]+:\d{1,5}\/[a-f0-9]{8}$/.test(address))
      throw Error("Use the host’s complete address:port/room code.");
    const s = (this.client = new WebSocket("ws://" + address, {
      maxPayload: 2e6,
      handshakeTimeout: 7000,
    }));
    await new Promise((resolve, reject) => {
      s.once("open", resolve);
      s.once("error", reject);
      s.once("close", () => reject(Error("Room rejected the connection.")));
    });
    s.on("message", (raw) => {
      try {
        this.emit(JSON.parse(raw));
      } catch {}
    });
    s.on("close", () => this.emit({ type: "disconnected" }));
    s.on("error", () => {});
    s.send(JSON.stringify({ type: "hello", name: String(name).slice(0, 16) }));
    return true;
  }
  send(data) {
    if(this.lan.server)return this.lan.send(data);
    const body = JSON.stringify(data);
    if (body.length > 2e6) return;
    if (this.client?.readyState === 1) this.client.send(body);
    else
      for (const s of this.peers.values()) if (s.readyState === 1) s.send(body);
  }
}
module.exports = { RoomTransport };
