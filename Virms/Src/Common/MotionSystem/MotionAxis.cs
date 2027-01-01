// Copyright (c) 2021-2022 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
namespace Virms.Common {
  using System.Threading;

  public class MotionAxis {
    private readonly IMophAppProxy _proxy;
    public MotionAxis(ushort servoNumber, string alias, IMophAppProxy mophApp) {
      ServoNumber = servoNumber;
      Alias = alias;
      _proxy = mophApp;
    }
    public ushort ServoNumber { get; }
    public string Alias { get; }
    public int Position {
      get { return Volatile.Read(ref _proxy.LatestMotorPosition[ServoNumber]); }
    }
  }
}
