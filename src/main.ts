// 从 Tauri 的 API 导入所需的模块
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";

// 引用所有 UI 元素，以实现交互
let serialPortSelect: HTMLSelectElement | null;
let enableLaserBtn: HTMLButtonElement | null;
let opticalPowerInput: HTMLInputElement | null;
let integrationTimeInput: HTMLInputElement | null;
let idleTimeInput: HTMLInputElement | null;
let averagingCountInput: HTMLInputElement | null;
let startSamplingBtn: HTMLButtonElement | null;
let cancelSamplingBtn: HTMLButtonElement | null;
let autoSaveCheckbox: HTMLInputElement | null;
let manualSaveBtn: HTMLButtonElement | null;
let savePathInput: HTMLButtonElement | null;
let fileNameInput: HTMLInputElement | null;
let spectrumCanvas: HTMLCanvasElement | null;
let ctx: CanvasRenderingContext2D | null;

// 用于存储采集到的光谱数据
let spectrumData: number[] = [];

// 获取并填充串口列表
async function listSerialPorts() {
  if (serialPortSelect) {
    try {
      // 调用 Rust 后端命令
      const ports: string[] = await invoke("list_serial_ports");
      console.log("Available serial ports:", ports);

      // 清空现有选项
      serialPortSelect.innerHTML = '<option value="" disabled selected>选择串口...</option>';

      // 填充新选项
      ports.forEach(port => {
        const option = document.createElement("option");
        option.value = port;
        option.textContent = port;
        serialPortSelect?.appendChild(option);
      });

      // 如果有串口，启用使能按钮
      if (enableLaserBtn) {
        enableLaserBtn.disabled = ports.length === 0;
      }

    } catch (error) {
      console.error("Failed to list serial ports:", error);
    }
  }
}

// 绘制光谱图
function drawSpectrum() {
  if (!ctx || !spectrumCanvas) return;

  const { width, height } = spectrumCanvas;
  ctx.fillStyle = '#ecf0f1'; // 与背景色匹配
  ctx.fillRect(0, 0, width, height);
  
  if (spectrumData.length === 0) {
    ctx.fillStyle = '#95a5a6';
    ctx.font = '1.2rem sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('光谱图像将显示在此处', width / 2, height / 2);
    return;
  }

  // 简单的折线图绘制
  ctx.strokeStyle = '#3498db';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const maxVal = Math.max(...spectrumData);
  const minVal = Math.min(...spectrumData);
  const range = maxVal - minVal;

  spectrumData.forEach((value, index) => {
    const x = (index / (spectrumData.length - 1)) * width;
    const y = height - ((value - minVal) / range) * height;
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();
}

// 初始化应用并绑定事件
async function initApp() {
  // 引用所有 UI 元素
  serialPortSelect = document.querySelector("#serial-port");
  enableLaserBtn = document.querySelector("#enable-laser-btn");
  opticalPowerInput = document.querySelector("#optical-power");
  integrationTimeInput = document.querySelector("#integration-time");
  idleTimeInput = document.querySelector("#idle-time");
  averagingCountInput = document.querySelector("#averaging-count");
  startSamplingBtn = document.querySelector("#start-sampling-btn");
  cancelSamplingBtn = document.querySelector("#cancel-sampling-btn");
  autoSaveCheckbox = document.querySelector("#auto-save-checkbox");
  manualSaveBtn = document.querySelector("#manual-save-btn");
  savePathInput = document.querySelector("#save-path");
  fileNameInput = document.querySelector("#file-name");
  spectrumCanvas = document.querySelector("#spectrum-canvas");
  if (spectrumCanvas) {
    ctx = spectrumCanvas.getContext('2d');
  }

  // 1. 串口绑定
  await listSerialPorts();
  if (enableLaserBtn && serialPortSelect) {
    enableLaserBtn.addEventListener('click', async () => {
      const selectedPort = serialPortSelect?.value;
      if (selectedPort) {
        try {
          const result: string = await invoke("enable_laser", { port: selectedPort });
          console.log(result);
          if (startSamplingBtn) {
            startSamplingBtn.disabled = false; // 启用采样按钮
          }
        } catch (error) {
          console.error("Failed to enable laser:", error);
        }
      }
    });
  }

  // 2-4. 参数设置 (实时更新)
  [opticalPowerInput, integrationTimeInput, averagingCountInput, idleTimeInput].forEach(input => {
    if (input) {
      input.addEventListener('input', async (e) => {
        const value = (e.target as HTMLInputElement).value;
        const id = (e.target as HTMLInputElement).id;
        // 这里的 invoke 可以根据需要调用不同的 Rust 命令
        console.log(`Setting ${id} to ${value}`);
      });
    }
  });

  // 5. 启动采样
  if (startSamplingBtn) {
    startSamplingBtn.addEventListener('click', async () => {
      try {
        if (cancelSamplingBtn) {
            startSamplingBtn.disabled = false; // 启用采样按钮
        }
        const result: string = await invoke("start_sampling");
        console.log(result);
        // 模拟接收数据并绘制
        spectrumData = Array.from({length: 500}, (_, i) => Math.sin(i / 50) * 100 + Math.random() * 50);
        drawSpectrum();
      } catch (error) {
        console.error("Failed to start sampling:", error);
      }
    });
  }

  // 6. 选择保存地址 (绑定到新按钮)
  if (savePathInput) {
    savePathInput.addEventListener('click', async () => {
      try {
        const selectedPath = await open({
          directory: true,
          title: "选择保存文件夹"
        });
  
        if (selectedPath) {
          if (savePathInput) {
            savePathInput.value = selectedPath;
          }
          if (manualSaveBtn && fileNameInput.value) {
            manualSaveBtn.disabled = false;
          }
       }
      } catch (error) {
        console.error("Failed to open dialog:", error);
      }
    });
  }

  [fileNameInput].forEach(input => {
    if (input) {
      input.addEventListener('input', async (e) => {
        const value = (e.target as HTMLInputElement).value;
        const id = (e.target as HTMLInputElement).id;
        if (manualSaveBtn && savePathInput.value) {
          manualSaveBtn.disabled = false;
        } else {
          manualSaveBtn.disabled = true;
        }
        // 这里的 invoke 可以根据需要调用不同的 Rust 命令
        console.log(`Setting ${id} to ${value}`);
      });
    }
  });

  // 7 & 8. 自动保存和手动保存
  if (manualSaveBtn && savePathInput && fileNameInput) {
    manualSaveBtn.addEventListener('click', async () => {
      const path = savePathInput.value;
      const fileName = fileNameInput.value || "spectrum";
      if (path) {
        try {
          const result: string = await invoke("save_data", { 
            path, 
            fileName,
            data: spectrumData 
          });
          console.log(result);
        } catch (error) {
          console.error("Failed to save data:", error);
        }
      }
    });
  }
}

// 确保在DOM加载完成后执行所有初始化
window.addEventListener("DOMContentLoaded", () => {
  initApp();
});

