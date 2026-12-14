using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

namespace MathBoardHome
{
    /// <summary>
    /// Shows the Windows touch keyboard. Simply starting TabTip.exe is unreliable on
    /// Windows 10/11 (the cause of "the keyboard sometimes doesn't appear"), so this asks the
    /// running keyboard host to toggle through its COM interface, then falls back to osk.exe.
    /// </summary>
    internal static class TouchKeyboard
    {
        [ComImport, Guid("4ce576fa-83dc-4F88-951c-9d0782b4e376")]
        private class UIHostNoLaunch { }

        [ComImport, Guid("37c994e7-432b-4834-a2f7-dce1f13b834b")]
        [InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        private interface ITipInvocation
        {
            void Toggle(IntPtr hwnd);
        }

        [DllImport("user32.dll")]
        private static extern IntPtr GetDesktopWindow();

        private static string TabTipPath => Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.CommonProgramFiles),
            @"microsoft shared\ink\TabTip.exe");

        /// <summary>
        /// Opens the keyboard only if it is not already on screen (a plain toggle would hide it).
        /// Used when a text box is tapped, which matters on boards Windows sees as a mouse:
        /// there Windows never opens the touch keyboard by itself.
        /// </summary>
        public static bool Show()
        {
            if (IsVisible()) return true;
            return Toggle();
        }

        public static bool IsVisible()
        {
            try
            {
                // Windows 10 keyboard host
                IntPtr tip = FindWindow("IPTip_Main_Window", null);
                if (tip != IntPtr.Zero)
                {
                    long style = GetWindowLong(tip, GWL_STYLE).ToInt64();
                    if ((style & WS_VISIBLE) != 0 && (style & WS_DISABLED) == 0) return true;
                }
                // Windows 11 keyboard host (TextInputHost): present but cloaked while hidden
                IntPtr core = FindWindowEx(IntPtr.Zero, IntPtr.Zero, "Windows.UI.Core.CoreWindow", "Microsoft Text Input Application");
                if (core != IntPtr.Zero && DwmGetWindowAttribute(core, DWMWA_CLOAKED, out int cloaked, sizeof(int)) == 0 && cloaked == 0)
                    return true;
                // classic on-screen keyboard already open
                if (Process.GetProcessesByName("osk").Length > 0) return true;
            }
            catch (Exception ex)
            {
                Log.Write("Keyboard visibility check failed: " + ex.Message);
            }
            return false;
        }

        private const int GWL_STYLE = -16;
        private const long WS_VISIBLE = 0x10000000L;
        private const long WS_DISABLED = 0x08000000L;
        private const int DWMWA_CLOAKED = 14;

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern IntPtr FindWindow(string cls, string title);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string cls, string title);

        [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")]
        private static extern IntPtr GetWindowLong(IntPtr hwnd, int index);

        [DllImport("dwmapi.dll")]
        private static extern int DwmGetWindowAttribute(IntPtr hwnd, int attr, out int value, int size);

        public static bool Toggle()
        {
            for (int attempt = 0; attempt < 2; attempt++)
            {
                try
                {
                    var tip = (ITipInvocation)new UIHostNoLaunch();
                    tip.Toggle(GetDesktopWindow());
                    Marshal.ReleaseComObject(tip);
                    return true;
                }
                catch (Exception ex)
                {
                    Log.Write($"Touch keyboard toggle failed (attempt {attempt + 1}): {ex.Message}");
                    // The host isn't running yet: start it, give it a moment, then try once more.
                    if (attempt == 0 && File.Exists(TabTipPath))
                    {
                        try { Process.Start(new ProcessStartInfo(TabTipPath) { UseShellExecute = true }); } catch { }
                        Thread.Sleep(600);
                    }
                }
            }

            // Last resort: the classic on-screen keyboard, which always opens.
            return Launcher.TryStart(Path.Combine(Environment.SystemDirectory, "osk.exe"), "");
        }
    }
}
