using System.Drawing;
using System.Text.Json;

namespace Ponte;

// Keep display-specific data out of exported connections and roaming profiles.
internal sealed record WindowPlacement(int Left, int Top, int Width, int Height, bool Maximized)
{
    static readonly string FilePath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Ponte", "window.json");

    public static WindowPlacement? Load()
    {
        try
        {
            var saved = JsonSerializer.Deserialize<WindowPlacement>(File.ReadAllText(FilePath));
            return saved is { Width: > 0, Height: > 0 } ? saved : null;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException) { return null; }
    }

    public static void Save(Rectangle normal, bool maximized)
    {
        if (normal.Width <= 0 || normal.Height <= 0) return;
        var saved = new WindowPlacement(normal.Left, normal.Top, normal.Width, normal.Height, maximized);
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(FilePath)!);
            var temp = FilePath + "." + Environment.ProcessId + ".tmp";
            File.WriteAllText(temp, JsonSerializer.Serialize(saved));
            File.Move(temp, FilePath, overwrite: true);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException) { /* Still allow shutdown. */ }
    }

    // A monitor may have been disconnected, or a remote desktop may now be smaller.
    public Rectangle Fit(IEnumerable<Rectangle> screens, Rectangle primary, Size minimum)
    {
        var target = primary;
        long best = 0;
        foreach (var screen in screens)
        {
            var dx = Math.Min((long)Left + Width, screen.Right) - Math.Max(Left, screen.Left);
            var dy = Math.Min((long)Top + Height, screen.Bottom) - Math.Max(Top, screen.Top);
            if (dx <= 0 || dy <= 0 || dx * dy <= best) continue;
            best = dx * dy;
            target = screen;
        }
        int w = Math.Min(target.Width, Math.Max(minimum.Width, Width));
        int h = Math.Min(target.Height, Math.Max(minimum.Height, Height));
        int x = best == 0 ? target.Left + (target.Width - w) / 2 : Math.Clamp(Left, target.Left, target.Right - w);
        int y = best == 0 ? target.Top + (target.Height - h) / 2 : Math.Clamp(Top, target.Top, target.Bottom - h);
        return new Rectangle(x, y, w, h);
    }
}
