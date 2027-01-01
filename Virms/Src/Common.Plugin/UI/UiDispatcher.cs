// Copyright (c) 2022 Stefan Grimm. All rights reserved.
// Licensed under the GPL. See LICENSE file in the project root for full license information.
//
using System;
using System.Windows;

namespace Virms.Common.UI {

  public static class UiDispatcher {
    public static void Run(Action action) {
      var dispatcher = Application.Current?.Dispatcher;
      if (dispatcher == null || dispatcher.CheckAccess()) {
        action();
      }
      else {
        dispatcher.BeginInvoke(action);
      }
    }
  }
}
