plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// El workflow «Publicar versión» pasa el número (v1.N → versionCode N)
val codigo = (project.findProperty("versionCode") as String?)?.toIntOrNull() ?: 1
val nombre = (project.findProperty("versionName") as String?) ?: "1.0"

// La pantalla (carpeta web/ del repositorio) se copia dentro de la APK
val copiarWeb by tasks.registering(Copy::class) {
    from(rootProject.file("../web"))
    into(layout.buildDirectory.dir("generated/web/web"))
}

android {
    namespace = "com.guillermorc.imaginart"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.guillermorc.imaginart"
        minSdk = 26
        targetSdk = 36
        versionCode = codigo
        versionName = nombre
    }

    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("generated/web"))

    buildFeatures { buildConfig = true }

    // Todas las APK con la misma clave: cada una se instala encima de la anterior (y Google reconoce la app al entrar)
    signingConfigs {
        create("imaginart") {
            storeFile = file("imaginart.keystore")
            storePassword = "imaginart"
            keyAlias = "imaginart"
            keyPassword = "imaginart"
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("imaginart")
        }
        debug { signingConfig = signingConfigs.getByName("imaginart") }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
}

tasks.named("preBuild") { dependsOn(copiarWeb) }

dependencies {
    implementation("androidx.core:core-ktx:1.16.0")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.browser:browser:1.8.0")
    // Entrar con Google en el propio móvil (y, si no puede, en el navegador)
    implementation("androidx.credentials:credentials:1.5.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.5.0")
    implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.1")
}
