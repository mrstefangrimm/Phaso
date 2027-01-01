// Copyright (c) 2019-2022 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
namespace Virms.Common {
  using System;
  using System.Collections.Generic;
  using System.IO.Ports;
  using System.Linq;
  using System.Timers;

  internal class SerialOutMessage {
    private const byte CMD = 2;
    private Dictionary<byte, byte[]> _servoData = new Dictionary<byte, byte[]>();

    public void Add(byte servo, UInt16 pos, UInt16 step) {
      var motorData = new byte[2];
      motorData[0] = (byte)((step << 4) | servo);
      motorData[1] = (byte)(pos);
      lock (_servoData) {
        if (_servoData.ContainsKey(servo)) {
          _servoData[servo] = motorData;
        }
        else {
          _servoData.Add(servo, motorData);
        }
      }
      //_servoData.Add(m, (byte)((step << 4) | (byte)m));
      //_servoData.Add((byte)(pos));
    }

    public void Add(SerialOutMessage moreData) {
      lock (_servoData) {
        moreData._servoData.Keys.ToList().ForEach(k => {
          if (_servoData.ContainsKey(k)) {
            _servoData[k] = moreData._servoData[k];
          }
          else {
            _servoData.Add(k, moreData._servoData[k]);
          }
        });
      }
    }

    public void Clear() {
      _servoData.Clear();
    }

    public byte[] Data {
      get {
        lock (_servoData) {
          int numBytes = _servoData.Values.Sum(x => x.Length);
          List<byte> serout = new List<byte>(1 + numBytes);
          serout.Add((byte)(CMD | (numBytes << 3)));
          _servoData.Values.ToList().ForEach(x => serout.AddRange(x));
          return serout.ToArray<byte>();
        }
        //byte[] serout = new byte[1 + _servoData.Count];
        //serout[0] = (byte)(CMD | (_servoData.Count << 3));
        //Array.Copy(_servoData.ToArray(), 0, serout, 1, _servoData.Count);
        //return serout;
      }
    }

  }

  public class MophAppProxy : IMophAppProxy, IDisposable {

    private const int _portBaudRate = 9600; // 9600, 38400, 115200;

    public SyncState State { get; private set; } = SyncState.Desynced;
    public byte[] LatestMotorPosition { get; private set; } = new byte[16];

    private SerialOutMessage _sendBuffer = new SerialOutMessage();
    private SerialPort _serialPort;
    private Timer _timer;
    private object _lockObject = new object();
    private bool _receivingText;
    private string _receivedText = string.Empty;
    private string _receivedCmd = string.Empty;

    public event EventHandler<LogOutputEventArgs> LogOutput;

    public MophAppProxy() {
      _timer = new Timer();
      _timer.AutoReset = false;
      _timer.Interval = 50;
      _timer.Elapsed += (o, e) => {
        bool keepRunning;
        lock (_lockObject) {
          var data = _sendBuffer.Data;
          if (data.Length > 1 && _serialPort != null && _serialPort.IsOpen) {
            SerialWrite(data, 0, data.Length);
            _sendBuffer.Clear();
          }
          keepRunning = _serialPort != null && _timer != null;
        }
        if (keepRunning) {
          _timer?.Start();
        }
      };
    }

    public void Dispose() {
      if (_timer != null) {
        _timer.Dispose();
        _timer = null;
      }
      SerialDisconnect();
    }

    public bool Connect(string comPort) {
      bool connected = SerialConnect(comPort);
      if (connected) {
        _timer.Start();
        SendSync();
      }
      return connected;
    }

    public void Disconnect() {
      _timer.Stop();
      SerialDisconnect();
    }
    
    public void GoTo(MophAppMotorTarget[] positions) {
      SerialOutMessage cmd = new SerialOutMessage();
      foreach (var pos in positions) {
        cmd.Add(pos.Channel, pos.Value, pos.StepSize);
      }
      Send(cmd);
    }

    public void SetCommandRegister(byte cmd) {
      bool sent = false;
      lock (_lockObject) {
        if (_serialPort != null && _serialPort.IsOpen) {
          byte[] syncMsg = new byte[1];
          syncMsg[0] = cmd;
          SerialWrite(syncMsg, 0, 1);
          sent = true;
        }
      }
      if (!sent) {
        LogOutput?.Invoke(this, new LogOutputEventArgs { Text = "Send 'Sync' failed since Serial Port is not open." });
      }
    }

    public void FreeMem() {
      bool sent = false;
      lock (_lockObject) {
        if (_serialPort != null && _serialPort.IsOpen) {
          byte[] syncMsg = new byte[1];
          syncMsg[0] = 19;
          SerialWrite(syncMsg, 0, 1);
          sent = true;
        }
      }
      if (!sent) {
        LogOutput?.Invoke(this, new LogOutputEventArgs { Text = "Send 'Sync' failed since Serial Port is not open." });
      }
    }

    private void Send(SerialOutMessage data) {
      bool sent = false;
      lock (_lockObject) {
        if (_serialPort != null && _serialPort.IsOpen) {
          _sendBuffer.Add(data);
          sent = true;
        }
      }
      if (!sent) {
        LogOutput?.Invoke(this, new LogOutputEventArgs { Text = "Send failed since Serial Port is not open." });
      }
    }

    private void SendSync() {
      bool sent = false;
      lock (_lockObject) {
        if (_serialPort != null && _serialPort.IsOpen) {
          byte[] syncMsg = new byte[1];
          syncMsg[0] = 11;
          SerialWrite(syncMsg, 0, 1);
          sent = true;
        }
      }
      if (!sent) {
        LogOutput?.Invoke(this, new LogOutputEventArgs { Text = "Send 'Sync' failed since Serial Port is not open." });
      }
    }

    private bool SerialConnect(string comPort) {
      SerialDisconnect();

      string logMsg = null;
      lock (_lockObject) {
        if (_serialPort == null) {
          _serialPort = new SerialPort(comPort, _portBaudRate);
          _serialPort.DataReceived += OnSerialPortDataReceived;
          try {
            _serialPort.Open();
            State = SyncState.Desynced;
          }
          catch (Exception e) {
            if (e.InnerException != null) {
              logMsg = e.InnerException.Message;
            }
            else {
              logMsg = e.Message;
            }
            SerialDisconnect();
          }
        }
      }
      if (logMsg != null) {
        LogOutput?.Invoke(this, new LogOutputEventArgs { Text = logMsg });
      }
      return _serialPort != null;
    }

    private void SerialDisconnect() {
      lock (_lockObject) {
        if (_serialPort != null) {
          _serialPort.DataReceived -= OnSerialPortDataReceived;
          try {
            if (_serialPort.IsOpen) {
              _serialPort.Close();
            }
          }
          catch (Exception) {
            // intentionally left blank
          }
                    _serialPort.Dispose();
          _serialPort = null;
        }
        _sendBuffer.Clear();
        _receivedText = string.Empty;
        _receivedCmd = string.Empty;
        _receivingText = false;
        State = SyncState.Desynced;
      }
    }

    private void OnSerialPortDataReceived(object sender, SerialDataReceivedEventArgs e) {
      List<string> logMessages = new List<string>();
      lock (_lockObject) {
        if (_serialPort == null) {
          return;
        }
        char[] serin = new char[_serialPort.BytesToRead];
        _serialPort.Read(serin, 0, serin.Length);

        if (State == SyncState.Desynced) {
          _receivedText += new string(serin);
          int index = _receivedText.IndexOf("Synced");
          if (index != -1) {
            string syncedData = _receivedText.Remove(0, index + 6);
            _receivedText = string.Empty;

            _receivingText = true;
            syncedData.ToList().ForEach(ch => {
              if (_receivingText && ch != '|') {
                _receivedText += ch;
              }
              if (ch == '|') {
                _receivingText = !_receivingText;
              }
            });
            State = SyncState.Synced;
          }
          logMessages.Add(State + _receivedText);
        }
        else if (State == SyncState.Synced) {

          serin.ToList().ForEach(ch => {
            if (ch == '|') {
              _receivingText = !_receivingText;

              if (!_receivingText) {
                var cmd = _receivedCmd;
                _receivedCmd = string.Empty;
                if (cmd.Length > 2 && cmd[0] == 'K') {
                  var freeMem = cmd.Substring(1);
                  logMessages.Add(string.Format("Free memory: {0} Bytes", freeMem));
                }
                else if (cmd.Length > 2 && cmd[0] >= '0' && cmd[0] <= '9') {
                  var servoNo = cmd[0] - '0';
                  var pos = byte.Parse(cmd.Substring(1));
                  System.Threading.Volatile.Write(ref LatestMotorPosition[servoNo], pos);
                }
                else if (cmd.Length > 2 && cmd[0] >= 'A' && cmd[0] <= 'F') {
                  var servoNo = cmd[0] - 'A' + 10;
                  var pos = byte.Parse(cmd.Substring(1));
                  System.Threading.Volatile.Write(ref LatestMotorPosition[servoNo], pos);
                }
              }
            }
            else {
              if (_receivingText) {
                _receivedText += ch;
              }
              else {
                _receivedCmd += ch;
              }
            }
          });

          int index = _receivedText.IndexOf("\r\n");
          if (index != -1) {
            string msg = _receivedText.Substring(0, index);
            logMessages.Add(msg);
            _receivedText = _receivedText.Substring(index + 2);
          }
        }
      }

      foreach (var msg in logMessages) {
        LogOutput?.Invoke(this, new LogOutputEventArgs { Text = msg });
      }
    }

    private void SerialWrite(byte[] buffer, int offset, int count) {
      try {
        _serialPort.Write(buffer, offset, count);
      }
      catch (Exception) {
        _timer?.Stop();
        SerialDisconnect();
        LogOutput?.Invoke(this, new LogOutputEventArgs { Text = "Write on Serial Port failed." });
      }
    }
  }
}
