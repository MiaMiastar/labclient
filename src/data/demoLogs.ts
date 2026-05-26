import type { LogLevel } from "../types";

export interface DemoLogItem {
  /** 界面展示的具体日志文案 */
  text: string;
  level?: LogLevel;
  source?: string;
  /** 原始报文（可选，折叠展示） */
  raw?: string;
}

export interface DemoLogPair {
  request: DemoLogItem;
  response: DemoLogItem;
}

function req(id: string, op: string, payload: Record<string, unknown>): string {
  return JSON.stringify({ id, op, payload });
}

function res(
  id: string,
  ok: boolean,
  data: Record<string, unknown>,
  device?: string
): string {
  return JSON.stringify({ id, ok, device, data });
}

/** 演示：具体可读日志 + 原始报文 */
export const DEMO_LOG_PAIRS: DemoLogPair[] = [
  {
    request: {
      text: "发起连接请求：AILab → JXU",
      raw: req("r-001", "session.connect", {
        client: "AILab",
        version: "0.1.0",
        labId: "JXU",
      }),
      source: "AILab",
      level: "system",
    },
    response: {
      text: "握手完成，会话已建立（sess-7f3a2c）",
      raw: res("r-001", true, {
        sessionId: "sess-7f3a2c",
        gateway: "192.168.1.10:8080",
        message: "握手完成，会话已建立",
      }, "gateway"),
      source: "JXU",
      level: "system",
    },
  },
  {
    request: {
      text: "实验入队：['Co_1.0', 'Fe_1.0', 'Ni_1.0']",
      raw: req("r-002", "experiment.queue", {
        tasks: ["Co_1.0", "Fe_1.0", "Ni_1.0"],
      }),
      source: "AILab",
    },
    response: {
      text: ">>> 任务已加入实验队列: ['Co_1.0', 'Fe_1.0', 'Ni_1.0']",
      raw: res("r-002", true, {
        queuePosition: 1,
        message: ">>> 任务已加入实验队列: ['Co_1.0', 'Fe_1.0', 'Ni_1.0']",
      }, "自动化平台"),
      source: "JXU",
    },
  },
  {
    request: {
      text: "关闭电动阀 1",
      raw: req("r-003", "valve.set", { valveId: 1, state: "close" }),
      source: "AILab",
    },
    response: {
      text: "电动阀 1 关闭",
      raw: res("r-003", true, { message: "电动阀 1 关闭" }, "电动阀"),
      source: "JXU",
    },
  },
  {
    request: {
      text: "下料电机 → 前往取料位",
      raw: req("r-004", "motor.move", {
        device: "feed_down",
        target: "pick_position",
      }),
      source: "AILab",
    },
    response: {
      text: "下料电机前往取料位",
      raw: res("r-004", true, { message: "下料电机前往取料位" }, "下料电机"),
      source: "JXU",
    },
  },
  {
    request: {
      text: "推料电机 → 前往接料位",
      raw: req("r-005", "motor.move", {
        device: "feed_push",
        target: "receive_position",
      }),
      source: "AILab",
    },
    response: {
      text: "推料电机前往接料位",
      raw: res("r-005", true, { message: "推料电机前往接料位" }, "推料电机"),
      source: "JXU",
    },
  },
  {
    request: {
      text: "关闭全部电动阀",
      raw: req("r-006", "valve.close_all", {}),
      source: "AILab",
    },
    response: {
      text: "已关闭所有电动阀",
      raw: res("r-006", true, { message: "已关闭所有电动阀" }, "电动阀"),
      source: "JXU",
    },
  },
  {
    request: {
      text: "停止蠕动泵 1~6",
      raw: req("r-007", "pump.stop", { pumpIds: [1, 2, 3, 4, 5, 6] }),
      source: "AILab",
    },
    response: {
      text: "停止泵 1~6",
      raw: res("r-007", true, {
        stopped: [1, 2, 3, 4, 5, 6],
        message: "停止泵 1~6",
      }, "蠕动泵组"),
      source: "JXU",
    },
  },
  {
    request: {
      text: "下料电机 → 前往下料位",
      raw: req("r-008", "motor.move", {
        device: "feed_down",
        target: "feed_position",
      }),
      source: "AILab",
    },
    response: {
      text: "下料电机到达下料位",
      raw: res("r-008", true, { message: "下料电机到达下料位" }, "下料电机"),
      source: "JXU",
    },
  },
  {
    request: {
      text: "打开振动电机",
      raw: req("r-009", "vibrate.set", { enabled: true }),
      source: "AILab",
    },
    response: {
      text: "振动电机打开",
      raw: res("r-009", true, { message: "振动电机打开" }, "振动电机"),
      source: "JXU",
    },
  },
  {
    request: {
      text: "读取液路压力",
      raw: req("r-010", "fluid.read", { sensor: "pressure" }),
      source: "AILab",
    },
    response: {
      text: "液路系统压力 0.32 MPa",
      raw: res("r-010", true, {
        pressure_mpa: 0.32,
        message: "液路系统压力 0.32 MPa",
      }, "液路系统"),
      source: "JXU",
    },
  },
  {
    request: {
      text: "电化学采样周期设为 100ms",
      raw: req("r-011", "electrochem.config", {
        samplePeriodMs: 100,
        channel: "CH1",
      }),
      source: "AILab",
    },
    response: {
      text: "电化学工作站采样周期 100ms",
      raw: res("r-011", true, {
        samplePeriodMs: 100,
        message: "电化学工作站采样周期 100ms",
      }, "电化学工作站"),
      source: "JXU",
    },
  },
  {
    request: {
      text: "查询实验结果：Ni_1.0",
      raw: req("r-012", "experiment.result", {
        task: "Ni_1.0",
        outputDir: "api_output/Ni_1.0_20260522_112320_2",
      }),
      source: "AILab",
    },
    response: {
      text: "已经推出镍片",
      raw: res("r-012", true, {
        status: "completed",
        message: "已经推出镍片",
        artifacts: ["api_output/Ni_1.0_20260522_112320_2"],
      }, "自动化平台"),
      source: "JXU",
    },
  },
];

export const DEMO_BOOTSTRAP_PAIRS: DemoLogPair[] = DEMO_LOG_PAIRS.slice(0, 4);
