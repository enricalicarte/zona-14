# Se pega una sola vez en Cloud Shell (shell.cloud.google.com), con el plan Blaze ya puesto.
# Deja que GitHub publique en este proyecto sin ninguna clave: solo desde este repositorio y desde la rama main.
P=futbol-zona14; R=enricalicarte/zona-14; S=publica@$P.iam.gserviceaccount.com
gcloud config set project $P
gcloud services enable compute.googleapis.com cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com cloudbilling.googleapis.com firebase.googleapis.com firebasehosting.googleapis.com eventarc.googleapis.com
N=$(gcloud projects describe $P --format='value(projectNumber)')
gcloud iam service-accounts create publica --display-name="Publica la web desde GitHub"; sleep 15
for r in viewer firebase.admin cloudfunctions.admin run.admin iam.serviceAccountUser secretmanager.admin artifactregistry.admin cloudbuild.builds.editor serviceusage.serviceUsageAdmin; do gcloud projects add-iam-policy-binding $P --member=serviceAccount:$S --role=roles/$r --condition=None --quiet >/dev/null && echo "permiso $r"; done
gcloud projects add-iam-policy-binding $P --member=serviceAccount:$N-compute@developer.gserviceaccount.com --role=roles/cloudbuild.builds.builder --condition=None --quiet >/dev/null
gcloud iam workload-identity-pools create github --location=global --display-name=GitHub
gcloud iam workload-identity-pools providers create-oidc zona14 --location=global --workload-identity-pool=github --issuer-uri=https://token.actions.githubusercontent.com --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" --attribute-condition="assertion.repository=='$R' && assertion.ref=='refs/heads/main'"
gcloud iam service-accounts add-iam-policy-binding $S --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/projects/$N/locations/global/workloadIdentityPools/github/attribute.repository/$R" --quiet >/dev/null && echo "LISTO. Numero del proyecto: $N"
