# AWS Free Plan deployment

This deploys the PWA and FastAPI backend from the local workspace to AWS in
Mumbai (`ap-south-1`), with a private RDS PostgreSQL database. The database
starts without user data; the API container applies Alembic migrations and
seeds the two baseline destinations (Coorg and Jaipur), their curated sample
routes, and no hotel or restaurant records until a catalog import is run.

## Resources

- One ARM64 EC2 `t4g.small` instance runs the web, API, and Caddy containers.
- One private RDS PostgreSQL `db.t4g.micro` instance with a managed database
  password.
- Two private ECR repositories hold the application images.
- AWS Systems Manager is used for remote deployment; inbound SSH is disabled.
- Caddy obtains and renews an HTTPS certificate for
  `wanderspark.duckdns.org`, a free DuckDNS subdomain mapped to the EC2 public
  IP. The PWA and API share the same HTTPS origin, so browser location and API
  requests work without purchasing a custom domain.
- The first deployment imports GeoNames populated-place records for India
  into PostgreSQL. Search is server-side; the full directory is not sent to
  the browser.

This is a single-instance practice deployment, not a highly available
production architecture. Database automated backups are disabled to minimize
usage. Export any data you want to keep before deleting the CloudFormation
stack.

## Cost and account constraints

Use this only with an AWS **Free Plan** account. AWS states that a Free Plan
account closes when its credits run out or after six months, whichever happens
first. Resources and the public URL will stop; do not upgrade the account if
you want to avoid charges. These resources consume AWS credits, so the Free Plan
may end before six months. The deploy script asks for an explicit confirmation
before provisioning.

AWS Free Plan eligibility is limited to eligible accounts and services. The
script cannot determine the billing plan or remaining credits; verify both in
the AWS Console before confirming deployment.

## Deploy

Prerequisites: Docker running, AWS CLI v2, an eligible AWS Free Plan account,
and both workspace folders side by side:

```text
workspace/
  trip-planner-pwa/
  trip-planner-server/
```

Sign in to the AWS account in the CLI, then run:

```bash
aws login
cd trip-planner-pwa
bash deploy/aws/deploy.sh
```

The script builds ARM64 images locally, creates the AWS stack, pushes the
images to ECR, deploys them over Systems Manager, and checks the HTTPS health
endpoint. It prompts for optional Gemini and Google Places API keys without
echoing them; press Enter to skip either. AI generation and Google place
photos remain unavailable until their corresponding key is configured.
The initial GeoNames import does not use Google API calls. Hotel, restaurant,
and attraction data must be loaded separately with the catalog refresh script;
Google Places API usage may incur charges. GeoNames data is
licensed under CC BY 4.0 and does not guarantee every hamlet or informal
locality is represented.

The app URL is `https://wanderspark.duckdns.org`. DuckDNS is a third-party
service. Stopping and starting the instance may change its public IP; update the
DuckDNS record and rerun the deploy script to restore the app URL and HTTPS.

## Remove the deployment

To stop AWS resource usage, delete the `wanderspark` CloudFormation stack in
the AWS Console. Stack deletion also deletes the PostgreSQL database and its
data. The ECR repositories are configured to retain only the newest three
deployment images while the stack exists.
