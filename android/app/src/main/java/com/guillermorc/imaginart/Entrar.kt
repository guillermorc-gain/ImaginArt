package com.guillermorc.imaginart

import android.app.Activity
import androidx.credentials.ClearCredentialStateRequest
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential

/**
 * Entrar con Google en el propio móvil (Credential Manager: la ventanita de Google con tus cuentas). Da el «ID token»,
 * que la página cambia por una sesión de Firebase del proyecto de Manager Dev. Si no se puede (sin cuenta de Google en
 * el móvil, o la app aún no está dada de alta con su huella en Firebase), devuelve null y se entra en el navegador. Si la cierras, "".
 */
object Entrar {
    // El cliente web del proyecto de Firebase de Manager Dev (el mismo que usa el servicio /entrar)
    private const val CLIENTE_WEB = "177789152290-2ggcc475l5oiosov07k1chqpdg9ijiq5.apps.googleusercontent.com"

    suspend fun conGoogle(a: Activity): String? = try {
        val opcion = GetSignInWithGoogleOption.Builder(CLIENTE_WEB).build()
        val r = CredentialManager.create(a).getCredential(a, GetCredentialRequest.Builder().addCredentialOption(opcion).build())
        val c = r.credential
        if (c is CustomCredential && c.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) GoogleIdTokenCredential.createFrom(c.data).idToken else null
    } catch (e: androidx.credentials.exceptions.GetCredentialCancellationException) {
        "" // la ha cerrado: no se abre el navegador
    } catch (e: Exception) {
        android.util.Log.w("ImaginArt", "Entrar con Google en el móvil: ${e.message}")
        null
    }

    suspend fun salir(a: Activity) { runCatching { CredentialManager.create(a).clearCredentialState(ClearCredentialStateRequest()) } }
}
