package com.mokshasewavolunteer

import android.content.ActivityNotFoundException
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.os.ParcelFileDescriptor
import android.util.Log
import android.webkit.MimeTypeMap
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.util.concurrent.TimeUnit
import com.facebook.react.modules.network.OkHttpClientProvider
import okhttp3.Request

/** FileProvider of this app, for handing downloaded chat files to other apps. */
class MokshaFileProvider : FileProvider()

/**
 * Opens a chat file (PDF etc.) like WhatsApp does: downloads it into the app's cache and hands it
 * to the phone's own viewer app, instead of opening the file's web link in the browser.
 */
class FileOpenerModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

  override fun getName() = "FileOpener"

  private companion object {
    const val TAG = "FileOpener"
    const val PAGE_WIDTH = 1240
    const val MAX_PAGES = 60
  }

  /** The file in the app's cache, downloaded once per link (a second tap opens straight away). */
  private fun localCopy(url: String, name: String): File {
    val dir = File(context.cacheDir, "shared_files").apply { mkdirs() }
    // Keep the real name (Hindi too) so the viewer shows it; drop only characters files cannot have.
    val safeName = name.replace(Regex("[\\\\/:*?\"<>|\\u0000-\\u001f]"), "_").trim().ifBlank { "file" }
    val file = File(dir, "${Integer.toHexString(url.hashCode())}_$safeName")
    if (!file.exists() || file.length() == 0L) {
      try {
        download(url, file)
      } catch (e: IOException) {
        // Some networks cannot reach res.cloudinary.com (Cloudflare); its second address
        // res-1.cloudinary.com (Akamai) serves the same file.
        val mirror = url.replace("://res.cloudinary.com/", "://res-1.cloudinary.com/")
        if (mirror == url) throw e
        Log.w(TAG, "Retrying from $mirror", e)
        download(mirror, file)
      }
    }
    return file
  }

  private fun viewIntent(file: File, mimeType: String?): Intent {
    val uri = FileProvider.getUriForFile(context, "${context.packageName}.mokshafileprovider", file)
    val type = mimeType?.takeIf { it.isNotBlank() }
      ?: MimeTypeMap.getSingleton().getMimeTypeFromExtension(file.extension.lowercase())
      ?: "*/*"
    return Intent(Intent.ACTION_VIEW)
      .setDataAndType(uri, type)
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
  }

  private fun launch(url: String, name: String, mimeType: String?, promise: Promise, chooser: Boolean) {
    Thread {
      try {
        val intent = viewIntent(localCopy(url, name), mimeType)
        context.startActivity(
          if (chooser) Intent.createChooser(intent, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) else intent,
        )
        promise.resolve(true)
      } catch (e: ActivityNotFoundException) {
        Log.w(TAG, "No viewer app for $name ($mimeType)", e)
        promise.reject("no_app", "No app found to open this file.")
      } catch (e: Exception) {
        Log.e(TAG, "Could not open $url", e)
        promise.reject("failed", e.message ?: "Could not open the file.")
      }
    }.start()
  }

  /** Hands the file to the phone's default viewer app. */
  @ReactMethod
  fun open(url: String, name: String, mimeType: String?, promise: Promise) = launch(url, name, mimeType, promise, false)

  /** Lets the person pick which app opens the file ("Open with"). */
  @ReactMethod
  fun openWith(url: String, name: String, mimeType: String?, promise: Promise) = launch(url, name, mimeType, promise, true)

  /**
   * Shows a PDF inside the app, like WhatsApp's preview: Android's own PdfRenderer draws every page
   * to an image in the cache, so it does not depend on whichever PDF app the phone has.
   * Resolves to [{ uri, width, height }] per page.
   */
  @ReactMethod
  fun renderPdf(url: String, name: String, promise: Promise) {
    Thread {
      try {
        val file = localCopy(url, name)
        val pagesDir = File(context.cacheDir, "pdf_pages/${Integer.toHexString(url.hashCode())}").apply { mkdirs() }
        val result = Arguments.createArray()
        ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY).use { fd ->
          PdfRenderer(fd).use { renderer ->
            val count = minOf(renderer.pageCount, MAX_PAGES)
            for (i in 0 until count) {
              renderer.openPage(i).use { page ->
                val width = PAGE_WIDTH
                val height = (page.height.toFloat() * width / page.width).toInt().coerceAtLeast(1)
                val out = File(pagesDir, "p$i.png")
                if (!out.exists() || out.length() == 0L) {
                  val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
                  bitmap.eraseColor(Color.WHITE)
                  page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
                  FileOutputStream(out).use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
                  bitmap.recycle()
                }
                result.pushMap(
                  Arguments.createMap().apply {
                    putString("uri", "file://${out.absolutePath}")
                    putInt("width", width)
                    putInt("height", height)
                  },
                )
              }
            }
          }
        }
        promise.resolve(result)
      } catch (e: SecurityException) {
        promise.reject("locked", "This PDF is password protected.")
      } catch (e: Exception) {
        Log.e(TAG, "Could not show PDF $url", e)
        promise.reject("failed", e.message ?: "Could not open the file.")
      }
    }.start()
  }

  /**
   * The app's own OkHttp: a short connect timeout per address, so when one server address of the
   * file host does not answer on this network it quickly tries the next one.
   */
  private val http by lazy {
    OkHttpClientProvider.getOkHttpClient().newBuilder()
      .connectTimeout(6, TimeUnit.SECONDS)
      .readTimeout(60, TimeUnit.SECONDS)
      .retryOnConnectionFailure(true)
      .build()
  }

  private fun download(url: String, file: File) {
    val part = File(file.parentFile, file.name + ".part")
    try {
      http.newCall(Request.Builder().url(url).build()).execute().use { response ->
        if (!response.isSuccessful) throw IOException("Download failed (${response.code})")
        val body = response.body ?: throw IOException("Empty file")
        body.byteStream().use { input -> FileOutputStream(part).use { input.copyTo(it) } }
      }
      if (!part.renameTo(file)) throw IOException("Could not save the file.")
    } finally {
      part.delete()
    }
  }
}
